#include "PtoCityBuilder.h"

#include "CompGeom/PolygonTriangulation.h"
#include "Components/DynamicMeshComponent.h"
#include "DynamicMesh/DynamicMesh3.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/MemoryReader.h"

DEFINE_LOG_CATEGORY_STATIC(LogPtoCity, Log, All);

using UE::Geometry::FDynamicMesh3;
using UE::Geometry::FIndex3i;

APtoCityBuilder::APtoCityBuilder()
{
	PrimaryActorTick.bCanEverTick = false;
	RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
}

bool APtoCityBuilder::LoadCity(const FString& Path, TArray<FPtoBuilding>& OutBuildings, TArray<FPtoRoad>& OutRoads, FString& OutError)
{
	TArray<uint8> Bytes;
	if (!FFileHelper::LoadFileToArray(Bytes, *Path))
	{
		OutError = FString::Printf(TEXT("Cannot read %s. Run Tools/AssetPipeline/export_unreal.py first."), *Path);
		return false;
	}
	FMemoryReader Ar(Bytes);
	uint8 Magic[4] = {};
	Ar.Serialize(Magic, 4);
	uint32 Version = 0, NumBuildings = 0, NumRoads = 0;
	Ar << Version << NumBuildings << NumRoads;
	if (FMemory::Memcmp(Magic, "PTOW", 4) != 0 || Version != 1)
	{
		OutError = TEXT("Unknown city file version.");
		return false;
	}

	OutBuildings.SetNum(NumBuildings);
	for (FPtoBuilding& B : OutBuildings)
	{
		uint32 Count = 0;
		Ar << B.FootZ << B.BaseZ << B.Height << B.Levels << B.Type << B.Approximated << B.Shop << Count;
		if (Ar.IsError() || int64(Count) * sizeof(FVector2f) > Ar.TotalSize() - Ar.Tell()) { OutError = TEXT("Truncated building record."); return false; }
		B.Ring.SetNumUninitialized(Count);
		Ar.Serialize(B.Ring.GetData(), Count * sizeof(FVector2f));
	}
	OutRoads.SetNum(NumRoads);
	for (FPtoRoad& R : OutRoads)
	{
		uint32 NameLength = 0, Count = 0;
		Ar << R.NodeA << R.NodeB << R.RoadClass << R.OneWay << R.Flags << R.Lanes << R.Width << R.SpeedKmh << NameLength;
		if (Ar.IsError() || NameLength > Ar.TotalSize() - Ar.Tell()) { OutError = TEXT("Truncated road record."); return false; }
		TArray<ANSICHAR> Utf8;
		Utf8.SetNumZeroed(NameLength + 1);
		Ar.Serialize(Utf8.GetData(), NameLength);
		R.Name = UTF8_TO_TCHAR(Utf8.GetData());
		Ar << Count;
		if (Ar.IsError() || int64(Count) * sizeof(FVector3f) > Ar.TotalSize() - Ar.Tell()) { OutError = TEXT("Truncated road geometry."); return false; }
		R.Points.SetNumUninitialized(Count);
		Ar.Serialize(R.Points.GetData(), Count * sizeof(FVector3f));
	}
	return !Ar.IsError();
}

static double SignedArea(const TArray<FVector2f>& Ring)
{
	double A = 0.0;
	for (int32 i = 0, j = Ring.Num() - 1; i < Ring.Num(); j = i++) { A += double(Ring[j].X) * Ring[i].Y - double(Ring[i].X) * Ring[j].Y; }
	return A * 0.5;
}

/** Appends a triangle whose visible side faces the given direction in Unreal's left-handed frame. */
static void AppendFacing(FDynamicMesh3& Mesh, const FVector3d& A, const FVector3d& B, const FVector3d& C, const FVector3d& Facing)
{
	const FVector3d ClockwiseNormal = FVector3d::CrossProduct(C - A, B - A);
	const int32 a = Mesh.AppendVertex(A), b = Mesh.AppendVertex(B), c = Mesh.AppendVertex(C);
	if (FVector3d::DotProduct(ClockwiseNormal, Facing) >= 0.0) { Mesh.AppendTriangle(a, b, c); } else { Mesh.AppendTriangle(a, c, b); }
}

static void AppendBuilding(FDynamicMesh3& Mesh, const FPtoBuilding& B)
{
	const int32 N = B.Ring.Num();
	if (N < 3) { return; }
	const double Top = B.BaseZ + B.Height, Sign = SignedArea(B.Ring) > 0.0 ? 1.0 : -1.0;
	for (int32 i = 0; i < N; ++i)
	{
		const FVector2f P = B.Ring[i], Q = B.Ring[(i + 1) % N];
		const FVector3d Outward((Q.Y - P.Y) * Sign, -(Q.X - P.X) * Sign, 0.0);
		const FVector3d A(P.X, P.Y, B.FootZ), D(Q.X, Q.Y, B.FootZ), E(Q.X, Q.Y, Top), F(P.X, P.Y, Top);
		AppendFacing(Mesh, A, D, E, Outward);
		AppendFacing(Mesh, A, E, F, Outward);
	}
	TArray<FVector2d> Polygon;
	Polygon.Reserve(N);
	for (const FVector2f& P : B.Ring) { Polygon.Emplace(P.X, P.Y); }
	TArray<FIndex3i> Triangles;
	PolygonTriangulation::TriangulateSimplePolygon<double>(Polygon, Triangles);
	for (const FIndex3i& T : Triangles)
	{
		AppendFacing(Mesh, FVector3d(Polygon[T.A].X, Polygon[T.A].Y, Top), FVector3d(Polygon[T.B].X, Polygon[T.B].Y, Top), FVector3d(Polygon[T.C].X, Polygon[T.C].Y, Top), FVector3d::UpVector);
	}
}

static void AppendRoad(FDynamicMesh3& Mesh, const FPtoRoad& R)
{
	const double Half = R.Width * 0.5, Lift = 6.0;
	for (int32 i = 0; i + 1 < R.Points.Num(); ++i)
	{
		const FVector3d P(R.Points[i]), Q(R.Points[i + 1]);
		const FVector3d Dir = FVector3d(Q.X - P.X, Q.Y - P.Y, 0.0).GetSafeNormal();
		const FVector3d Side(-Dir.Y * Half, Dir.X * Half, 0.0), Up(0.0, 0.0, Lift);
		AppendFacing(Mesh, P - Side + Up, P + Side + Up, Q + Side + Up, FVector3d::UpVector);
		AppendFacing(Mesh, P - Side + Up, Q + Side + Up, Q - Side + Up, FVector3d::UpVector);
	}
}

void APtoCityBuilder::Clear()
{
	for (UDynamicMeshComponent* Section : Sections) { if (Section) { Section->DestroyComponent(); } }
	Sections.Reset();
}

void APtoCityBuilder::Build()
{
	Clear();
	TArray<FPtoBuilding> Buildings;
	TArray<FPtoRoad> Roads;
	FString Error;
	const FString Path = FPaths::ConvertRelativePathToFull(FPaths::ProjectDir() / DataFile);
	if (!LoadCity(Path, Buildings, Roads, Error)) { UE_LOG(LogPtoCity, Error, TEXT("%s"), *Error); return; }

	const FVector2D Centre(GetActorLocation());
	auto InRange = [&](double X, double Y) { return BuildRadius <= 0.f || FVector2D::Distance(FVector2D(X, Y), Centre) < BuildRadius; };
	auto Cell = [&](double X, double Y) { return FIntPoint(FMath::FloorToInt(X / SectionSize), FMath::FloorToInt(Y / SectionSize)); };
	TMap<FIntPoint, FDynamicMesh3> BuildingMeshes, RoadMeshes;
	for (const FPtoBuilding& B : Buildings) { if (B.Ring.Num() && InRange(B.Ring[0].X, B.Ring[0].Y)) { AppendBuilding(BuildingMeshes.FindOrAdd(Cell(B.Ring[0].X, B.Ring[0].Y)), B); } }
	for (const FPtoRoad& R : Roads) { if (R.RoadClass < 10 && R.Points.Num() > 1 && InRange(R.Points[0].X, R.Points[0].Y)) { AppendRoad(RoadMeshes.FindOrAdd(Cell(R.Points[0].X, R.Points[0].Y)), R); } }

	auto Spawn = [this](TMap<FIntPoint, FDynamicMesh3>& Meshes, UMaterialInterface* Material)
	{
		for (TPair<FIntPoint, FDynamicMesh3>& Pair : Meshes)
		{
			UDynamicMeshComponent* Section = NewObject<UDynamicMeshComponent>(this);
			Section->SetupAttachment(RootComponent);
			Section->SetUsingAbsoluteLocation(true);
			Section->RegisterComponent();
			Section->SetMesh(MoveTemp(Pair.Value));
			Section->SetComplexAsSimpleCollisionEnabled(true, true);
			if (Material) { Section->SetMaterial(0, Material); }
			AddInstanceComponent(Section);
			Sections.Add(Section);
		}
	};
	Spawn(BuildingMeshes, BuildingMaterial);
	Spawn(RoadMeshes, RoadMaterial);
	UE_LOG(LogPtoCity, Log, TEXT("Built %d sections from %d buildings and %d road edges."), Sections.Num(), Buildings.Num(), Roads.Num());
}

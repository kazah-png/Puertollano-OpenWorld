#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "PtoCityBuilder.generated.h"

class UDynamicMeshComponent;
class UMaterialInterface;

struct FPtoBuilding
{
	float FootZ = 0.f, BaseZ = 0.f, Height = 0.f;
	uint8 Levels = 1, Type = 0, Approximated = 0, Shop = 0;
	TArray<FVector2f> Ring;
};

struct FPtoRoad
{
	uint32 NodeA = 0, NodeB = 0;
	uint8 RoadClass = 0, OneWay = 0, Flags = 0, Lanes = 0;
	float Width = 0.f, SpeedKmh = 0.f;
	FString Name;
	TArray<FVector3f> Points;
};

/** Reads Data/Generated/Unreal/city.bin and builds blockout meshes for buildings and roads. */
UCLASS()
class PUERTOLLANOOW_API APtoCityBuilder : public AActor
{
	GENERATED_BODY()

public:
	APtoCityBuilder();

	/** Path relative to the project directory. */
	UPROPERTY(EditAnywhere, Category = "Puertollano")
	FString DataFile = TEXT("../Data/Generated/Unreal/city.bin");

	/** Side of the square mesh sections, in centimetres. */
	UPROPERTY(EditAnywhere, Category = "Puertollano", meta = (ClampMin = "10000"))
	float SectionSize = 25000.f;

	/** Only geometry inside this radius of the actor is built. Zero builds everything. */
	UPROPERTY(EditAnywhere, Category = "Puertollano", meta = (ClampMin = "0"))
	float BuildRadius = 100000.f;

	UPROPERTY(EditAnywhere, Category = "Puertollano")
	TObjectPtr<UMaterialInterface> BuildingMaterial;

	UPROPERTY(EditAnywhere, Category = "Puertollano")
	TObjectPtr<UMaterialInterface> RoadMaterial;

	UFUNCTION(CallInEditor, Category = "Puertollano")
	void Build();

	UFUNCTION(CallInEditor, Category = "Puertollano")
	void Clear();

	static bool LoadCity(const FString& Path, TArray<FPtoBuilding>& OutBuildings, TArray<FPtoRoad>& OutRoads, FString& OutError);

private:
	UPROPERTY()
	TArray<TObjectPtr<UDynamicMeshComponent>> Sections;
};

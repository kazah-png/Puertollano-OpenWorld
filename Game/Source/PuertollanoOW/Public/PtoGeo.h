#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "PtoGeo.generated.h"

/** Conversions between ETRS89 / UTM 30N (EPSG:25830) and Unreal world space. */
UCLASS()
class PUERTOLLANOOW_API UPtoGeo : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	/** World origin: Fuente Agria, Paseo de San Gregorio. */
	static constexpr double OriginEasting = 403713.0;
	static constexpr double OriginNorthing = 4282700.0;
	/** Altitude in metres that maps to Z = 0. */
	static constexpr double DatumMetres = 600.0;

	/** +X east, +Y south, +Z up, centimetres. */
	UFUNCTION(BlueprintPure, Category = "Puertollano|Geo")
	static FVector UtmToWorld(double Easting, double Northing, double Altitude)
	{
		return FVector((Easting - OriginEasting) * 100.0, (OriginNorthing - Northing) * 100.0, (Altitude - DatumMetres) * 100.0);
	}

	/** Returns easting, northing and altitude in metres. */
	UFUNCTION(BlueprintPure, Category = "Puertollano|Geo")
	static FVector WorldToUtm(const FVector& World)
	{
		return FVector(World.X / 100.0 + OriginEasting, OriginNorthing - World.Y / 100.0, World.Z / 100.0 + DatumMetres);
	}
};

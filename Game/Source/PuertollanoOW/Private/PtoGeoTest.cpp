#include "Misc/AutomationTest.h"
#include "PtoGeo.h"

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FPtoGeoRoundTrip, "Puertollano.Geo.RoundTrip", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FPtoGeoRoundTrip::RunTest(const FString&)
{
	const FVector Station = UPtoGeo::UtmToWorld(403297.0, 4283106.0, 700.0);
	TestTrue(TEXT("Station lies west of the origin"), Station.X < 0.0);
	TestTrue(TEXT("Station lies north of the origin (negative Y)"), Station.Y < 0.0);
	const FVector Back = UPtoGeo::WorldToUtm(Station);
	TestTrue(TEXT("Round trip within a millimetre"), Back.Equals(FVector(403297.0, 4283106.0, 700.0), 0.001));
	return true;
}
#endif

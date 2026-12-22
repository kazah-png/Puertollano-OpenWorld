using UnrealBuildTool;

public class PuertollanoOWTarget : TargetRules
{
	public PuertollanoOWTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.Add("PuertollanoOW");
	}
}

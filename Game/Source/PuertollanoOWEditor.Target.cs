using UnrealBuildTool;

public class PuertollanoOWEditorTarget : TargetRules
{
	public PuertollanoOWEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.Add("PuertollanoOW");
	}
}

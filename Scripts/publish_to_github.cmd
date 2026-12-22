@echo off
rem Creates the public GitHub repository from this folder with the local Git identity and GitHub CLI session.
setlocal
cd /d "%~dp0.."
where git >nul 2>&1 || (echo Git was not found. & pause & exit /b 1)
where gh >nul 2>&1 || (echo GitHub CLI was not found. & pause & exit /b 1)
gh auth status || (echo Run "gh auth login" first. & pause & exit /b 1)
if not exist .git (
  git init -b main || goto :fail
)
git add -A || goto :fail
git diff --cached --quiet || git commit -m "Add world pipeline, playable prototype and Unreal project foundation" || goto :fail
gh repo create Puertollano-OpenWorld --public --source . --remote origin --push --description "An immersive open-world video game set in a geographically reconstructed Puertollano, Spain, featuring realistic urban environments, driving, exploration, dynamic simulation, and original gameplay systems." || goto :fail
gh repo edit --add-topic open-world --add-topic unreal-engine --add-topic openstreetmap --add-topic gis --add-topic threejs --add-topic puertollano --add-topic game-development
echo.
echo Done.
pause
exit /b 0
:fail
echo.
echo Something failed. Nothing else was changed.
pause
exit /b 1

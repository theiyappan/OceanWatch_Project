@echo off
echo Starting git operations...

echo.
echo Checking git status...
git status

echo.
echo Adding all changes...
git add .

echo.
echo Committing changes...
git commit -m "Implement comprehensive admin system with analytics and reporting

Features implemented:
- Admin utilities for role checking (adminUtils.ts)
- Admin access to Analytics page in navbar and sidebar
- Post reporting system with database integration
- PostReportsDialog for admin to view and manage user reports
- Enhanced Header and NavigationSidebar components
- Simplified Profile page for admin users
- Admin can delete any post and view all reports
- Flag functionality: users report posts, admin views reports
- RLS policies and SQL setup scripts for post_reports table
- Consistent analytics experience for all authorized users"

echo.
echo Pushing to remote repository...
git push

echo.
echo Git operations completed!
pause

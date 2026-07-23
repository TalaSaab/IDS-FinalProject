Import-Module SQLPS
Invoke-Sqlcmd -ConnectionString 'Server=.\SQLEXPRESS;Database=IdsProjectDb;Trusted_Connection=True;TrustServerCertificate=True;Encrypt=False;MultipleActiveResultSets=True' -Query "SELECT COUNT(*) AS ClickUpUsers FROM AspNetUsers WHERE ClickUpUserId IS NOT NULL; SELECT COUNT(*) AS ClickUpTasks FROM Tasks WHERE ExternalSource = 'ClickUp';"

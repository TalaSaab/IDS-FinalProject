Import-Module SQLPS
Invoke-Sqlcmd -ConnectionString 'Server=.\SQLEXPRESS;Database=IdsProjectDb;Trusted_Connection=True;TrustServerCertificate=True;Encrypt=False;MultipleActiveResultSets=True' -Query "SELECT ApplicationUserId, WorkspaceId, WorkspaceName, TeamId, IsActive FROM ClickUpConnections WHERE IsActive = 1;" | ConvertTo-Json -Depth 5

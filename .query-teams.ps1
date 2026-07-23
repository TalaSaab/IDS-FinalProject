Import-Module SQLPS
Invoke-Sqlcmd -ConnectionString 'Server=.\SQLEXPRESS;Database=IdsProjectDb;Trusted_Connection=True;TrustServerCertificate=True;Encrypt=False;MultipleActiveResultSets=True' -Query "SELECT TOP 5 Id, Name FROM Teams ORDER BY CreatedAt DESC;" | ConvertTo-Json -Depth 5

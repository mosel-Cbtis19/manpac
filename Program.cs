using System.Text.Json;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    WebRootPath = "public"
});

if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("ASPNETCORE_URLS")))
{
    builder.WebHost.UseUrls("http://localhost:5050");
}

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

var dataDir = Path.Combine(app.Environment.ContentRootPath, "data");
var leaderboardPath = Path.Combine(dataDir, "leaderboard.json");
var fileLock = new SemaphoreSlim(1, 1);

var jsonOptions = new JsonSerializerOptions
{
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    WriteIndented = true
};

// Asegura que la carpeta y el archivo inicial existan
Directory.CreateDirectory(dataDir);
if (!File.Exists(leaderboardPath))
{
    var seed = new List<ScoreEntry>
    {
        new("PAC", 12400, 3, DateTimeOffset.UtcNow.AddDays(-2)),
        new("NEO", 9850, 2, DateTimeOffset.UtcNow.AddDays(-1)),
        new("BIT", 7200, 2, DateTimeOffset.UtcNow.AddHours(-12))
    };
    await File.WriteAllTextAsync(leaderboardPath, JsonSerializer.Serialize(seed, jsonOptions));
}

async Task<List<ScoreEntry>> ReadScoresAsync()
{
    var json = await File.ReadAllTextAsync(leaderboardPath);
    var entries = JsonSerializer.Deserialize<List<ScoreEntry>>(json, jsonOptions);
    return entries ?? [];
}

static List<ScoreEntry> SortTop(IEnumerable<ScoreEntry> entries, int take) =>
    entries
        .OrderByDescending(e => e.Score)
        .ThenByDescending(e => e.Level)
        .ThenBy(e => e.CreatedAt)
        .Take(take)
        .ToList();

app.MapGet("/api/health", () => Results.Ok(new
{
    status = "ok",
    game = "ManPac",
    timestamp = DateTimeOffset.UtcNow
}));

app.MapGet("/api/audio/{fileName}", (string fileName) =>
{
    var safeName = Path.GetFileName(fileName);
    if (!string.Equals(safeName, fileName, StringComparison.Ordinal) ||
        !safeName.EndsWith(".mp3", StringComparison.OrdinalIgnoreCase))
    {
        return Results.BadRequest(new { error = "Archivo de audio inválido." });
    }

    var rootCandidate = Path.Combine(app.Environment.ContentRootPath, safeName);
    var audioDirCandidate = Path.Combine(app.Environment.WebRootPath, "audio", safeName);
    var resolved = File.Exists(rootCandidate) ? rootCandidate : audioDirCandidate;

    if (!File.Exists(resolved))
    {
        return Results.NotFound();
    }

    return Results.File(resolved, "audio/mpeg", enableRangeProcessing: true);
});

app.MapGet("/api/leaderboard", async () =>
{
    await fileLock.WaitAsync();
    try
    {
        var entries = await ReadScoresAsync();
        return Results.Ok(SortTop(entries, 10));
    }
    finally
    {
        fileLock.Release();
    }
});

app.MapPost("/api/leaderboard", async (ScoreRequest request) =>
{
    var cleanedName = new string(
        (request.Player ?? string.Empty)
            .Trim()
            .Where(ch => !char.IsControl(ch))
            .ToArray());

    if (string.IsNullOrWhiteSpace(cleanedName) || cleanedName.Length > 12)
    {
        return Results.BadRequest(new
        {
            error = "El alias del jugador debe tener entre 1 y 12 caracteres."
        });
    }

    if (request.Score is < 0 or > 9_999_999)
    {
        return Results.BadRequest(new
        {
            error = "El puntaje debe estar entre 0 y 9,999,999."
        });
    }

    if (request.Level is < 1 or > 999)
    {
        return Results.BadRequest(new
        {
            error = "El nivel debe estar entre 1 y 999."
        });
    }

    var newEntry = new ScoreEntry(
        cleanedName.ToUpperInvariant(),
        request.Score,
        request.Level,
        DateTimeOffset.UtcNow);

    await fileLock.WaitAsync();
    try
    {
        var entries = await ReadScoresAsync();
        entries.Add(newEntry);

        var persisted = SortTop(entries, 50);
        await File.WriteAllTextAsync(
            leaderboardPath,
            JsonSerializer.Serialize(persisted, jsonOptions));

        var topTen = persisted.Take(10).ToList();
        var rank = persisted.FindIndex(e => e == newEntry) + 1;

        return Results.Created("/api/leaderboard", new
        {
            entry = newEntry,
            rank = rank > 0 ? rank : (int?)null,
            leaderboard = topTen
        });
    }
    finally
    {
        fileLock.Release();
    }
});

app.Run();

record ScoreRequest(string? Player, int Score, int Level);
record ScoreEntry(string Player, int Score, int Level, DateTimeOffset CreatedAt);

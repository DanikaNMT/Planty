namespace Planty.Infrastructure.Services;

using SkiaSharp;

/// <summary>
/// Small versions of pictures for lists. They are made the first time somebody asks and kept in
/// the temp folder, so the originals and the uploads folder stay untouched.
/// </summary>
public class Thumbnails
{
    private const int MaxSide = 640;
    private readonly string _folder = Path.Combine(Path.GetTempPath(), "planty-thumbnails");
    private readonly SemaphoreSlim _oneAtATime = new(1);

    public Thumbnails() => Directory.CreateDirectory(_folder);

    /// <summary>The path of the small version, or null if the picture can't be read.</summary>
    public async Task<string?> GetAsync(Guid id, string originalPath, CancellationToken cancellationToken)
    {
        var path = Path.Combine(_folder, $"{id}.jpg");
        if (File.Exists(path)) return path;

        // A photo from a phone takes a lot of memory once unpacked
        await _oneAtATime.WaitAsync(cancellationToken);
        try
        {
            if (File.Exists(path)) return path;
            return Create(originalPath, path) ? path : null;
        }
        finally { _oneAtATime.Release(); }
    }

    private static bool Create(string from, string to)
    {
        using var codec = SKCodec.Create(from);
        if (codec == null) return false;
        using var original = SKBitmap.Decode(codec);
        if (original == null) return false;

        var scale = Math.Min(1f, (float)MaxSide / Math.Max(original.Width, original.Height));
        using var small = original.Resize(
            new SKSizeI(Math.Max(1, (int)(original.Width * scale)), Math.Max(1, (int)(original.Height * scale))),
            new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear));
        if (small == null) return false;

        using var upright = Turn(small, codec.EncodedOrigin);
        var temporary = to + ".part";
        using (var file = File.Create(temporary))
            upright.Encode(file, SKEncodedImageFormat.Jpeg, 80);
        File.Move(temporary, to, overwrite: true);
        return true;
    }

    /// <summary>Phones store photos sideways with a note on how to turn them.</summary>
    private static SKBitmap Turn(SKBitmap source, SKEncodedOrigin origin)
    {
        var (w, h) = (source.Width, source.Height);
        var sideways = (int)origin >= 5;
        var result = new SKBitmap(sideways ? h : w, sideways ? w : h);
        using var canvas = new SKCanvas(result);
        // JPEG has no transparency
        canvas.Clear(SKColors.White);
        canvas.SetMatrix(origin switch
        {
            SKEncodedOrigin.TopRight => new SKMatrix(-1, 0, w, 0, 1, 0, 0, 0, 1),
            SKEncodedOrigin.BottomRight => new SKMatrix(-1, 0, w, 0, -1, h, 0, 0, 1),
            SKEncodedOrigin.BottomLeft => new SKMatrix(1, 0, 0, 0, -1, h, 0, 0, 1),
            SKEncodedOrigin.LeftTop => new SKMatrix(0, 1, 0, 1, 0, 0, 0, 0, 1),
            SKEncodedOrigin.RightTop => new SKMatrix(0, -1, h, 1, 0, 0, 0, 0, 1),
            SKEncodedOrigin.RightBottom => new SKMatrix(0, -1, h, -1, 0, w, 0, 0, 1),
            SKEncodedOrigin.LeftBottom => new SKMatrix(0, 1, 0, -1, 0, w, 0, 0, 1),
            _ => SKMatrix.Identity
        });
        canvas.DrawBitmap(source, 0, 0);
        return result;
    }
}

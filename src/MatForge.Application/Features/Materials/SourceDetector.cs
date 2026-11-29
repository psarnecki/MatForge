using MatForge.Data.Enums;

namespace MatForge.Application.Features.Materials;

// Identifies a link's source from its host, treating any subdomain as part of the domain
public static class SourceDetector
{
    private static readonly (string Domain, MaterialSource Source)[] Domains =
    [
        ("youtube.com", MaterialSource.YouTube),
        ("youtu.be", MaterialSource.YouTube),
        ("instagram.com", MaterialSource.Instagram),
        ("tiktok.com", MaterialSource.TikTok),
        ("facebook.com", MaterialSource.Facebook),
        ("fb.com", MaterialSource.Facebook),
        ("fb.watch", MaterialSource.Facebook)
    ];

    public static MaterialSource Detect(string url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri))
        {
            return MaterialSource.Other;
        }

        foreach (var (domain, source) in Domains)
        {
            if (uri.Host.Equals(domain, StringComparison.OrdinalIgnoreCase)
                || uri.Host.EndsWith("." + domain, StringComparison.OrdinalIgnoreCase))
            {
                return source;
            }
        }

        return MaterialSource.Other;
    }
}

import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from "@nestjs/common";

interface YouTubeSearchItem {
  id: {
    videoId?: string;
  };
  snippet: {
    title: string;
    description: string;
    channelTitle: string;
    publishedAt: string;
    thumbnails?: {
      high?: { url: string };
      medium?: { url: string };
      default?: { url: string };
    };
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
  error?: {
    message?: string;
  };
}

@Injectable()
export class YouTubeTrailersService {
  async searchTrailers(title: string, year?: string) {
    const apiKey = process.env.YOUTUBE_API_KEY;

    if (!apiKey || apiKey === "YOUR_ACTUAL_API_KEY") {
      throw new ServiceUnavailableException(
        "YouTube API key is not configured.",
      );
    }

    const cleanTitle = title?.trim();

    if (!cleanTitle) {
      throw new BadRequestException("Movie title is required.");
    }

    const cleanYear = year?.trim();

    if (cleanYear && !/^\d{4}$/.test(cleanYear)) {
      throw new BadRequestException("Year must contain four digits.");
    }

    const searchQuery = [
      cleanTitle,
      cleanYear,
      "official trailer",
    ]
      .filter(Boolean)
      .join(" ");

    const params = new URLSearchParams({
      part: "snippet",
      type: "video",
      maxResults: "10",
      q: searchQuery,
      key: apiKey,
      videoEmbeddable: "true",
      safeSearch: "moderate",
    });

    let response: Response;

    try {
      response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
        {
          method: "GET",
          signal: AbortSignal.timeout(15000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        "Could not connect to YouTube. Please try again.",
      );
    }

    const data = (await response.json()) as YouTubeSearchResponse;

    if (!response.ok) {
      throw new InternalServerErrorException(
        data.error?.message || "YouTube trailer search failed.",
      );
    }

    return {
      query: searchQuery,
      results: (data.items ?? [])
        .filter((item) => item.id?.videoId)
        .map((item) => {
          const videoId = item.id.videoId!;

          return {
            videoId,
            title: item.snippet.title,
            description: item.snippet.description,
            channelTitle: item.snippet.channelTitle,
            publishedAt: item.snippet.publishedAt,
            thumbnail:
              item.snippet.thumbnails?.high?.url ||
              item.snippet.thumbnails?.medium?.url ||
              item.snippet.thumbnails?.default?.url ||
              null,
            youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
            embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
          };
        }),
    };
  }
}

import { log } from './log-util.js';
import { httpPost } from './http-util.js';

// AniList 别名对照：公开 GraphQL 免登录，用任意语言剧名查英文/日文/罗马音/同义词候选。
// 只在自动匹配失败后调用；超时/被拦/无结果返回空数组，不影响原匹配。
const ANILIST_QUERY = `query ($search: String) {
  Page(perPage: 3) {
    media(search: $search, type: ANIME) {
      title { romaji english native }
      synonyms
    }
  }
}`;

export async function searchAniListAliasTitles(keyword, timeoutMs = 5000) {
  if (!keyword) return [];
  try {
    const response = await Promise.race([
      httpPost('https://graphql.anilist.co', JSON.stringify({
        query: ANILIST_QUERY,
        variables: { search: keyword },
      }), {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        },
        timeout: timeoutMs,
      }),
      new Promise(resolve => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    const media = response?.data?.data?.Page?.media || [];
    const titles = [];
    for (const item of media) {
      const candidates = [
        item?.title?.native,
        item?.title?.english,
        item?.title?.romaji,
        ...(item?.synonyms || []),
      ];
      for (const raw of candidates) {
        const title = (raw || '').trim();
        if (title && !titles.includes(title)) titles.push(title);
      }
    }
    return titles;
  } catch (error) {
    log('error', '[system] [anilist] alias search error:', { message: error.message });
    return [];
  }
}

import { log } from './log-util.js'
import {httpGet, httpPost} from "./http-util.js";
import { globals } from '../configs/globals.js';

// ---------------------
// 豆瓣 API 工具方法
// ---------------------

// 豆瓣 API GET 请求
async function doubanApiGet(url) {
  const doubanApi = "https://m.douban.com/rexxar/api/v2";
  const headers = {
    "Referer": "https://m.douban.com/movie/",
    "Content-Type": "application/json",
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
  };

  if (globals.doubanCookie) {
    headers["Cookie"] = globals.doubanCookie;
  }

  try {
    const response = await httpGet(`${doubanApi}${url}`, {
      method: 'GET',
      headers
    });
    if (response.status != 200) return null;

    return response;
  } catch (error) {
    log("error", "[system] [douban] GET API error:", {
      message: error.message,
      name: error.name,
      stack: error.stack,
    });
    return null;
  }
}

// 豆瓣 API POST 请求
async function doubanApiPost(url, data={}) {
  const doubanApi = "https://api.douban.com/v2";

  try {
    const response = await httpPost(`${doubanApi}${url}`,
        JSON.stringify({...data, apikey: "0ac44ae016490db2204ce0a042db2916"}), {
      method: 'GET',
      headers: {
        "Referer": "https://api.douban.com",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
      }
    });
    if (response.status != 200) return null;

    return response;
  } catch (error) {
    log("error", "[system] [douban] POST API error:", {
      message: error.message,
      name: error.name,
      stack: error.stack,
    });
    return null;
  }
}

// 使用 豆瓣 API 查询片名
export async function searchDoubanTitles(keyword, count = 20) {
  const url = `/search?q=${encodeURIComponent(keyword)}&start=0&count=${count}&type=movie`;
  return await doubanApiGet(url);
}

// 豆瓣别名对照：用任意语言剧名查豆瓣，返回中文剧名候选（去季号后缀、去重）。
// 公开接口免登录；超时/失败返回空数组，调用方按无别名处理，不影响原匹配。
export async function searchDoubanAliasTitles(keyword, timeoutMs = 5000) {
  if (!keyword) return [];
  try {
    const response = await Promise.race([
      searchDoubanTitles(keyword, 5),
      new Promise(resolve => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    const data = response?.data;
    const items = [...(data?.subjects?.items || []), ...(data?.smart_box || [])];
    const titles = [];
    for (const item of items) {
      const raw = item?.target?.title || item?.title || '';
      const title = raw.replace(/\s*第[一二三四五六七八九十\d]+季\s*$/, '').trim();
      if (title && !titles.includes(title)) titles.push(title);
    }
    return titles;
  } catch (error) {
    log("error", "[system] [douban] alias search error:", { message: error.message });
    return [];
  }
}

// 使用 豆瓣 公开 API 查询片名
export async function searchDoubanTitlesByPublic(keyword, count = 20) {
  const url = `/movie/search`;
  const data = { q: keyword, start: 0, count: count };
  return await doubanApiPost(url, data);
}

// 使用 豆瓣 API 查询详情
export async function getDoubanDetail(doubanId) {
  const url = `/movie/${doubanId}?for_mobile=1`;
  return await doubanApiGet(url);
}

// 通过 imdbId 使用 豆瓣 API 查询 doubanInfo
export async function getDoubanInfoByImdbId(imdbId) {
  const url = `/movie/imdb/${imdbId}`;
  return await doubanApiPost(url);
}

import React from 'react'
import blogposts from "./blogposts"

// Turn a post title into a URL-friendly slug. Unicode letters (e.g. Chinese
// characters) are kept so titles like "小红书" still get a readable URL.
export function slugify(title) {
  return title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
}

// Blog posts with their date encoding and unique slug attached, sorted newest
// first. Cached so the list and detail pages agree on the same slugs.
let cachedPosts = null

export function getBlogPosts() {
  if (cachedPosts) return cachedPosts

  // Work on copies so encoding/sorting doesn't mutate the imported data
  const posts = blogposts.map((post) => ({ ...post }))

  // Sort blogposts by date of publication (descending order)
  let bpDate = []; // Dates as strings
  for (let k = 0; k < posts.length; k++) {
    bpDate.push(posts[k]["date"]);
    let parsedDate = bpDate[k].split("/").map((num) => parseInt(num));
    let month = parsedDate[0];
    let day = parsedDate[1];
    let year = parsedDate[2];
    let encoding = day + month * 31 + year * 12 * 31; // A numerical value to represent each date. One to one mapping of date to encoding (I think lol).
    //console.log(encoding);
    posts[k]["encoding"] = encoding; // Associate each encoding with its respective blog post
  }

  posts.sort((a, b) => {
    return (a.encoding > b.encoding) ? -1 : ((a.encoding === b.encoding) ? 0 : 1); // -1 means blogpost a shows up at a lower index (before) blogpost b if and only if a is newer. 0 == equal, we don't care. 1 == a is older so it should go later down in the list
  })

  // Give each post a unique slug for its own page
  const slugCounts = new Map()
  posts.forEach((post, index) => {
    const baseSlug = slugify(post.title) || `post-${index + 1}`
    const count = (slugCounts.get(baseSlug) || 0) + 1
    slugCounts.set(baseSlug, count)
    post.slug = count === 1 ? baseSlug : `${baseSlug}-${count}`
  })

  cachedPosts = posts
  return cachedPosts
}

// Pull the plain text out of a post's JSX content so we can show a preview on
// the blog index. Figures are skipped so captions don't lead the excerpt.
function collectText(node, out) {
  if (node === null || node === undefined || typeof node === "boolean") return

  if (typeof node === "string" || typeof node === "number") {
    out.push(String(node))
    return
  }

  if (Array.isArray(node)) {
    node.forEach((child) => collectText(child, out))
    return
  }

  if (React.isValidElement(node)) {
    if (node.type === "figure" || node.type === "img" || node.type === "figcaption") return
    if (node.type === "br") {
      out.push(" ")
      return
    }
    collectText(node.props.children, out)
  }
}

export function getExcerpt(content, maxLength = 200) {
  const parts = []
  collectText(content, parts)

  const text = parts.join(" ").replace(/\s+/g, " ").trim()
  if (text.length <= maxLength) return text

  const cut = text.slice(0, maxLength)
  const lastSpace = cut.lastIndexOf(" ")
  const trimmed = cut.slice(0, lastSpace > 0 ? lastSpace : maxLength).trim()

  return `${trimmed}…`
}

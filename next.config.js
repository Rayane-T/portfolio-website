/** @type {import('next').NextConfig} */
// The old site had separate pages; they now live as sections of the home page.
// Next.js matches these case-insensitively, so /Projects is covered too.
const nextConfig = {
  async redirects() {
    return [
      { source: "/projects", destination: "/#projects", permanent: false },
      { source: "/work", destination: "/#research", permanent: false },
      { source: "/leadership", destination: "/#service", permanent: false },
      { source: "/blog", destination: "/", permanent: false },
      { source: "/travel", destination: "/", permanent: false },
      { source: "/resume", destination: "/resume.pdf", permanent: false },
    ];
  },
  // Rewrites run after real pages, so this only catches the old capitalised link.
  async rewrites() {
    return [{ source: "/BucketList", destination: "/bucketlist" }];
  },
};

module.exports = nextConfig;

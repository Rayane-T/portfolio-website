/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/projects", destination: "/#projects", permanent: false },
      { source: "/work", destination: "/#experience", permanent: false },
      { source: "/leadership", destination: "/#service", permanent: false },
      { source: "/resume", destination: "/resume.pdf", permanent: false },
      { source: "/blog", destination: "/", permanent: false },
      { source: "/travel", destination: "/", permanent: false },
    ];
  },
  async rewrites() {
    // Old links used /BucketList; matching is case-insensitive, so a redirect would loop.
    return [{ source: "/BucketList", destination: "/bucketlist" }];
  },
};

module.exports = nextConfig;

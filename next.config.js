/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/:path(projects|Projects)", destination: "/#projects", permanent: true },
      { source: "/:path(work|Work)", destination: "/#experience", permanent: true },
      { source: "/:path(leadership|Leadership)", destination: "/#service", permanent: true },
      { source: "/Resume", destination: "/resume", permanent: true },
      { source: "/BucketList", destination: "/bucketlist", permanent: true },
      { source: "/Blog", destination: "/blog", permanent: true },
      { source: "/Travel", destination: "/travel", permanent: true },
    ];
  },
};

module.exports = nextConfig;

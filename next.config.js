/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // Everything now lives on one page; old routes land on their section.
    return [
      { source: "/projects", destination: "/#projects", permanent: false },
      { source: "/work", destination: "/#experience", permanent: false },
      { source: "/leadership", destination: "/#service", permanent: false },
      { source: "/resume", destination: "/#about", permanent: false },
      { source: "/:p(blog|travel)", destination: "/", permanent: false },
    ];
  },
};

module.exports = nextConfig;

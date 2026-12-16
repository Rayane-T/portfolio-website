/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/:p(projects)", destination: "/#projects", permanent: false },
      { source: "/:p(work|leadership)", destination: "/#record", permanent: false },
      { source: "/:p(resume)", destination: "/#abstract", permanent: false },
      { source: "/:p(blog|travel)", destination: "/", permanent: false },
    ];
  },
};

module.exports = nextConfig;

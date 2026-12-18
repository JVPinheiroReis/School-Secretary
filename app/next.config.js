/** @type {import('next').NextConfig} */
const nextConfig = {
	distDir: process.env.NEXT_DIST_DIR || ".next",
	images: {
		unoptimized: process.env.NODE_ENV === "development",
	},
};

module.exports = nextConfig;

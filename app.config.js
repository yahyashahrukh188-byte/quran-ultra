// WEB_BASE is the folder the web app is served from, such as /quran-ultra on GitHub Pages.
module.exports = ({ config }) => (process.env.WEB_BASE ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE } } : config);

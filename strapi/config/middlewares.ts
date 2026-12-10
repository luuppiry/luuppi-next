export default [
  "strapi::logger",
  "strapi::errors",
  "strapi::security",
  "strapi::cors",
  "strapi::poweredBy",
  {
    name: "strapi::query",
    config: {
      arrayLimit: 500,
    },
  },
  {
    name: "strapi::body",
    config: {
      formLimit: "256mb",
      jsonLimit: "256mb",
      textLimit: "256mb",
      formidable: {
        maxFileSize: 250 * 1024 * 1024, // 256mb in bytes
      },
    },
  },
  "strapi::session",
  "strapi::favicon",
  "strapi::public",
  "global::validation",
];

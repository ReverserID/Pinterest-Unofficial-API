/**
 * Fixtures extracted from live HTTP Toolkit captures of the Pinterest web
 * client. Each fixture is a real request/response pair (identifiers
 * curated, values as captured).
 *
 * Source captures:
 *  - 43df403f…  POST ApiResource/create (fingerprint submit)
 *  - ac60dab7…  POST ApiSResource/create (app bootstrap, 593 KB)
 *  - e5f91fdd…  POST ApiCResource/create (event log)
 *  - ef2582c4…  POST UserSessionResource/create (v3_login_user)
 *  - e4c3baf3…  GET  BaseSearchResource/get (v3_search_pins)
 *  - 30efe952…  POST BaseSearchResource/get (paged search)
 *  - d9fd1977…  GET  UserHomefeedResource/get (v3_home_feed)
 *  - 6a4b9392…  POST BoardResource/create (board creation)
 *  - 5616fa0d…  POST /_/graphql/ (UnauthHomePageBrandBoardsEagerQuery)
 *  - 4609ab55…  POST /secure/sso_info/
 */

export const capturedSearchRequest = {
  url: "https://id.pinterest.com/resource/BaseSearchResource/get/",
  sourceUrl: "/search/pins/?q=anime&rs=typed",
  data: {
    options: {
      query: "anime",
      scope: "pins",
      appliedProductFilters: "---",
      domains: null,
      user: null,
      seoDrawerEnabled: false,
      applied_unified_filters: null,
      auto_correction_disabled: false,
      filter_genai: false,
      journey_depth: null,
      source_id: null,
      source_module_id: null,
      source_url: "/search/pins/?q=anime&rs=typed",
      static_feed: false,
      selected_one_bar_modules: null,
      query_pin_sigs: null,
      page_size: null,
      gated: null,
      price_max: null,
      price_min: null,
      query_image_pins: null,
      request_params: null,
      top_pin_ids: null,
      article: null,
      corpus: null,
      filters: null,
      rs: "typed",
    },
    context: {},
  },
} as const;

export const capturedPagedSearch = {
  url: "https://id.pinterest.com/resource/BaseSearchResource/get/",
  sourceUrl: "/search/pins/?q=anime&rs=typed",
  bookmarks: [
    "Y2JVSG81V2sxcmNHRlpWM1J5VFVad1ZsWlVWbFJXTVVreVZWZHpOVll4U1hkTlNHUlhVbnBHTTFsdGMzaGphelZaVW14b1YxSllRbEZXYlhSclpXMVJlRlZzV2xaaVJYQlBWV3hvVTJWV1pISlhhM1JYVm10V05sVldVbE5XVjBWNVZXdG9XbFpzVmpSVWJYaHJaRVV4V0ZKdGJGZGlSbGt5Vm10a2QxTXhVblJWV0dSUVZteGFXRll3WkZOVlJsWnlWbXhhYkdKR1NqQlVWbFozVkcxS1NWRnJiRlppUmtwUVZrUkdXbVZHV25GV2JHaFhaV3RhVkZaR1VrSk9Wa3BYVm01U2FWSlViRzlaYkdoT1pERlplVTFZWkdwaGVrWlhWRlphVjFkdFZuSlRhemxhWWtaYWFGbHFSbXRYUlRGWFkwZDRhR1ZzV2xkV1ZscFRVakZXUjFOWVpFOVhSVnBXVkZaa1UxUXhjRmhqZWxaWFZteEtNRlJXVlRGaVIwcFpWR3BTVjFKRlNuWlVhMXBTWlVaT2MxcEhSbE5TTWswMVdtdGFWMU5YU2paVmJYaFRWMGRvUmxkc1ZsZGhNV1J6VjFod2FGSkdjRmxaYTJSdVpXeFNWbFpVUmxkV2JYY3lWbGR6TldGSFNsaFVhbFpYVW5wR00xWXljM2hqYXpWWFZtMW9iR0V3Y0ZCV1YzUmhVbTFSZUZSWWJHdFNNMUpYV1d0YVMxSldhM2RWYlRsYVZqQmFlVlZzVWtkV1YwcElWV3hvV2xac2NIcFdNRnBoVmxaYWNrOVdaRk5pV0dONVZtcEtORlV5VG5KTlZscE9VMGQ0V1ZacldrdFpWbkJZWTNwR2ExSnRVbFpWTW5SM1ZHeEtkVkZzV2xoaWJrSklWbFZhWVZOSFJraFBWbWhvVFZWd1RWZFdWbFpsUmxwWFlqTndZVkpVYkhCV2JYaDNUVVphU0UxSWFGUmlWa1l6Vkd4V1YxVnNXa1pPVlRsVlZqTm9lVlJWV210amJIQkhZMFUxVTJKclNYZFdWekI0WWpGU2RGSnVUbE5YUjNoWlZtMTRTMlJXY0VWU2JtUlRWbTFTVmxWdGN6RlVhekI1WVVaR1YxWXphR2haVkVFMVVXeENWVTFVYUU5U1JsVjZWREJTV2s1Rk5YRlhWRXBQWVd4Vk1WUnJVa0pOUlRWRVkwVm9WbFpZWkhoYWExSmFaVVV4Y1ZKdGNGcGlWbXcyVkd0U2NrMVZNVmhTVkVwUFZrWkZlVmR0Y0VKTlJURkZWbFJLVGxKRlNuRlhXSEJYWVRBMWRGVllhRkJTUlRWd1YxWlNWazFWT1VoV2JURmFWakJXTmxkV1VrOWhWVEZWVkZSR1drMXNjSFJYYkdSV1RVVTFWVlZZYUZwaVZYQnpWR3RTVDA5R1VuSldiR2h0VVZRd09XWkVVVEZPZW1jeVQwUlpNazVxV1RGUFZGRjNUa1JSY1ZJeFJrMUxibmMwVFVSS2JFNHlTbWhOYWtsNVRrUlZlRmt5VFhsWmFsVXpXWHBSTWsxVVZYcFBWMUUxVDBSbmVVMUVTWGhPUjBwb1dXcFpNMDlYVlhkT1ZHdDRXa1JaZUU1dFJtdE5lbWN6VFhwbk5WbFhVVFJPZWxKcVprVTFSbFl6ZHowPXxVSG81VEdWWFRuTk5SelZ6VG0wMWJrOUVNV1pOVkdobVRGUkdPRTVFVlROUFJGazBUbXBaTWs1cVZUVk9SRUV3VGtOd1NGVlZkM0ZtUkdSc1RUSmFhMWxxWTNsT2FrRjZUVzFHYUUxcVFYcE9ha2swV2xkYWJWcFhVbXBPZWtreVdsZEpkMDVIU1hoT2JWcHNUWHBCTVZwVVl6TmFWR2Q0V1hwRmVrOVhXbWhOYWtKc1dtcE5lRnBIVm1wT2VrNDRWR3RXV0daQlBUMD18Tm9uZXw0NTc4Njg2NjY2NTk0MDQ0KkdRTCp8MWRkNTQ0NzBmNmZjZDNkZGNiNDgwYWY5MDY3ZDZiOGIxYTJhOGU3NTM4NjNmNGY5NzQzNzc3Njc3ZWI3NzI4NHxORVd8",
  ],
} as const;

export const capturedLogin = {
  url: "https://id.pinterest.com/resource/UserSessionResource/create/",
  sourceUrl: "/",
  options: {
    username_or_email: "cp@imtaqin.id",
    password: "REDACTED",
    get_user: true,
    app_type_from_client: 5,
    visited_pages_before_login: '[{"path":"/","pageType":"home","ts":1788064367617}]',
    arkoseSessionToken:
      "21418d07b16109a23.0441343901|r=us-east-1|meta=3|metabgclr=transparent|metaiconclr=%23757575|guitextcolor=%23000000|pk=F5675B21-025B-4843-983C-38D86DEB394B|at=40|sup=1|rid=27|ag=101|cdn_url=https%3A%2F%2Fokra.pinterest.com%2Fcdn%2Ffc|surl=https%3A%2F%2Fokra.pinterest.com|smurl=https%3A%2F%2Fokra.pinterest.com%2Fcdn%2Ffc%2Fassets%2Fstyle-manager",
    recaptchaV3Token: "REDACTED",
    ui_component: "home_page.Login",
    handler: "www/index.js",
  },
} as const;

export const capturedBoardCreate = {
  url: "https://id.pinterest.com/resource/BoardResource/create/",
  sourceUrl: "/pin-creation-tool/",
  options: {
    name: "Anime",
    description: "",
    privacy: "public",
    collab_board_email: true,
    aux_data: { source: "board_picker" },
  },
} as const;

export const capturedHomefeed = {
  url: "https://id.pinterest.com/resource/UserHomefeedResource/get/",
  sourceUrl: "/",
  options: {
    field_set_key: "hf_grid",
    in_nux: false,
    in_news_hub: false,
    static_feed: false,
    bookmarks: ["REDACTEDBOOKMARK"],
  },
} as const;

export const capturedSsoInfo = {
  url: "https://id.pinterest.com/secure/sso_info/",
  body: { email: "cp@imtaqin.id" },
} as const;

export const capturedGraphql = {
  url: "https://id.pinterest.com/_/graphql/",
  operationName: "UnauthHomePageBrandBoardsEagerQuery",
  queryHash:
    "07106d965aea9a35dbfc5fbb6d91f91e3fa609c0789e53ea927c8c4abf3e3c97",
  variables: {
    board0: "893683188496761494",
    board1: "1013380422343399549",
    board2: "911838324494607035",
    board3: "1127237050422490529",
    isBoard3Eager: true,
  },
} as const;

/** Response bodies (compact, key fields only) as captured. */
export const capturedSearchResponse = {
  endpoint_name: "v3_search_pins",
  status: "success",
  code: 0,
  data_keys: [
    "clientTrackingParams",
    "nag",
    "shouldAppendGlobalSearch",
    "results",
    "rankedGuides",
    "sensitivity",
    "oneBarModules",
    "queryL1VerticalIds",
  ],
} as const;

export const capturedLoginResponse = {
  endpoint_name: "v3_login_user",
  status: "success",
  code: 0,
  data: {
    token_type: "bearer",
    user: {
      id: "1084523291425072855",
      username: "cp1456",
      first_name: "Cp",
      email: "cp@imtaqin.id",
    },
  },
} as const;

export const capturedGraphqlResponse = {
  data: {
    board0: {
      __typename: "V3GetBoard",
      data: {
        entityId: "893683188496761494",
        coverPin: { imageUrl: "https://i.pinimg.com/1200x/..." },
        followedByMe: false,
      },
    },
  },
} as const;
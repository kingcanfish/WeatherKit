import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { onRequest } from "../functions/[[route]].js";
import ColorfulClouds from "../src/class/ColorfulClouds.mjs";
import QWeather from "../src/class/QWeather.mjs";
import WeatherAlerts from "../src/class/WeatherAlerts.mjs";
import { Request as processRequestDev } from "../src/process/Request.dev.mjs";
import { Request as processRequest } from "../src/process/Request.mjs";

globalThis.require = createRequire(import.meta.url);

const pagesDirectory = new URL("../pages/", import.meta.url);
const sourceHtml = `<!doctype html>
<html>
    <head><title>建邺天气预警</title></head>
    <body>
        <h1 class="c-submenu__location">建邺</h1>
        <span class="c-submenu__location-adm">江苏 南京</span>
        <div class="c-city-warning-events warning--orange">
            <h3>建邺区气象台发布雷暴橙色预警信号。</h3>
            <p>发布日期：2026-07-31T11:00:00+08:00</p>
            <p class="warning-events__txt">预计午后将出现雷暴天气。</p>
            <div class="warning-explain"><h4>Description</h4><p>可能伴有短时强降水。</p></div>
            <div class="warning-defense__txt"><p>1. 注意防范雷电。</p><p>2. 远离高大树木。</p></div>
        </div>
        <div class="c-city-warning-around"></div>
        <div class="c-data-source">
            <a href="http://www.12379.cn" class="data-source__txt">预警数据来源：国家预警信息发布中心</a>
        </div>
    </body>
</html>`;
const qWeatherAlertAPI = {
    metadata: {
        attributions: ["国家预警信息发布中心", "当前预警数据可能存在延迟或信息过时，以官方数据发布为准。"],
    },
    alerts: [
        {
            id: "202608021748225061499885",
            areaId: "320100",
            areaName: "南京市",
            senderName: "南京市气象台",
            issuedTime: "2026-08-02T09:48Z",
            effectiveTime: "2026-08-02T09:48Z",
            onsetTime: "2026-08-02T09:48Z",
            expiresTime: "2026-08-03T09:48Z",
            eventType: { name: "高温", code: "1009" },
            severity: "severe",
            headline: "南京市气象台发布高温橙色预警信号。",
            description: "南京市气象台2026年08月02日17时44分继续发布高温橙色预警信号：预计明天全市大部分地区的日最高气温可达37℃以上，请注意防暑降温。",
            criteria: "日最高气温升至37℃以上",
            responseTypes: ["monitor"],
            instruction: "1. 有关部门和单位按照职责落实防暑降温保障措施；\n2. 尽量避免在高温时段进行户外活动；\n3. 对老、弱、病、幼人群提供防暑降温指导；\n4. 高温条件下作业人员应当缩短连续工作时间。",
        },
    ],
};
const colorfulCloudsRealtimeAPI = {
    status: "ok",
    api_version: "v2.6",
    lang: "zh_CN",
    server_time: 1640759880,
    location: [39.976, 116.3176],
    result: {
        alert: {
            status: "ok",
            content: [
                {
                    province: "北京市",
                    status: "预警中",
                    code: "0501",
                    description: "海淀区气象台29日07时25分发布大风蓝色预警,预计，当前至29日16时，海淀区将有3、4级偏北风，阵风6、7级，请注意防范。",
                    regionId: "101010200",
                    county: "无",
                    pubtimestamp: 1640733900,
                    latlon: [39.959912, 116.298056],
                    city: "海淀区",
                    alertId: "11010841600000_20211229072633",
                    title: "海淀区气象台发布大风蓝色预警[IV/一般]",
                    adcode: "110108",
                    source: "国家预警信息发布中心",
                    location: "北京市海淀区",
                    request_status: "ok",
                },
            ],
            adcodes: [
                { adcode: 110000, name: "北京市" },
                { adcode: 110108, name: "海淀区" },
            ],
        },
        realtime: {
            status: "ok",
            cloudrate: 0.1,
            skycon: "CLEAR_DAY",
            humidity: 0.4,
            precipitation: { local: { intensity: 0 } },
            pressure: 101325,
            temperature: 20,
            apparent_temperature: 20,
            visibility: 10,
            wind: { direction: 90, speed: 5 },
        },
    },
};
const colorfulCloudsCAPAlertAPI = {
    alerts: [
        {
            id: "urn:oid:2.49.0.1.840.0.test",
            region_code: "US",
            source: 1,
            msg_type: 1,
            event_name: "Flash Flood Warning.",
            categories: [2],
            urgency: 1,
            severity: 2,
            certainty: 2,
            sent_time: 1735689600,
            effective_time: 1735689660,
            onset_time: 1735689720,
            expires_time: 1735776000,
            references: [],
            areas: [
                {
                    area_desc: "Los Angeles",
                    geocodes: [{ value_name: "UGC", value: "CAC037", namespace: "NWS_UGC" }],
                    polygons: [],
                    circles: [],
                },
            ],
            language_code: "en-US",
            sender_name: "NWS Los Angeles/Oxnard CA",
            headline: "Flash Flood Warning issued for Los Angeles",
            description: "Flash flooding caused by excessive rainfall is expected.",
            instruction: "1. Move to higher ground immediately.\n2. Avoid flooded roads.",
        },
    ],
};

test("Pages Functions only receive WeatherKit API routes", async () => {
    const routes = JSON.parse(await readFile(new URL("_routes.json", pagesDirectory), "utf8"));
    assert.deepEqual(routes, {
        version: 1,
        include: ["/api/*", "/weatherkit.apple.com/api/*"],
        exclude: [],
    });
});

test("WeatherAlerts standardization stays provider-agnostic", async () => {
    const source = await readFile(new URL("../src/class/WeatherAlerts.mjs", import.meta.url), "utf8");
    assert.doesNotMatch(source, /\bqWeather\b|\bQWeather\b/);
});

test("response WeatherAlert injection only selects and merges provider slot objects", async () => {
    for (const path of ["../src/process/Response.mjs", "../src/process/Response.dev.mjs"]) {
        const source = await readFile(new URL(path, import.meta.url), "utf8");
        const injectWeatherAlerts = source.match(/async function InjectWeatherAlerts\([\s\S]*?(?=\n\/\*\*)/)?.[0] ?? "";

        assert.match(source, /case "weatherAlerts": \{[\s\S]*body\.weatherAlerts = await InjectWeatherAlerts\(body\.weatherAlerts, Settings, enviroments\)/);
        assert.match(injectWeatherAlerts, /newWeatherAlerts = await enviroments\.colorfulClouds\.WeatherAlert\(\)/);
        assert.match(injectWeatherAlerts, /newWeatherAlerts = await enviroments\.qWeather\.WeatherAlert\(\)/);
        assert.match(injectWeatherAlerts, /newWeatherAlerts = await enviroments\.qWeather\.WeatherAlertWeb\(weatherAlerts\?\.detailsUrl\)/);
        assert.match(injectWeatherAlerts, /if \(newWeatherAlerts\?\.metadata\) \{[\s\S]*weatherAlerts\.metadata = \{ \.\.\.weatherAlerts\?\.metadata, \.\.\.newWeatherAlerts\.metadata \}/);
        assert.doesNotMatch(injectWeatherAlerts, /QWeather\.(?:ParseWeatherAlertPageURL|BuildAppleAlertDetailsURL|FetchWeatherAlertPage)|attributionUrl|Console\.debug/);
    }
});

test("response provider logos are finalized inside Inject methods", async () => {
    const injectMethods = ["InjectCurrentWeather", "InjectForecastDaily", "InjectForecastHourly", "InjectForecastNextHour", "InjectWeatherAlerts"];
    for (const path of ["../src/process/Response.mjs", "../src/process/Response.dev.mjs"]) {
        const source = await readFile(new URL(path, import.meta.url), "utf8");
        const topLevel = source.slice(0, source.indexOf("async function InjectCurrentWeather"));

        assert.doesNotMatch(topLevel, /\.metadata\.providerLogo\s*=/);
        for (const [index, method] of injectMethods.entries()) {
            const end = injectMethods[index + 1] ? source.indexOf(`async function ${injectMethods[index + 1]}`) : source.indexOf("async function InjectAirQuality");
            const body = source.slice(source.indexOf(`async function ${method}`), end);
            assert.match(body, /\.metadata\.providerLogo\s*\|\|=\s*providerNameToLogo\(/, `${path}: ${method}`);
        }
    }
});

test("QWeather HTML extraction is separated from WeatherAlert construction", async () => {
    const attributionUrl = new URL("https://www.qweather.com/severe-weather/jianye-101190110.html");
    const extracted = QWeather.ExtractWeatherAlertPage(sourceHtml);
    const alerts = WeatherAlerts.Build(extracted, {
        attributionUrl,
        identifier: "jianye-101190110",
        language: "zh-CN",
        countryCode: "CN",
    });

    assert.equal(extracted.areaName, "建邺");
    assert.equal(extracted.source, "建邺区气象台");
    assert.equal(extracted.alerts[0].description, "建邺区气象台发布雷暴橙色预警信号。");
    assert.equal(extracted.alerts[0].eventName, "雷暴橙色预警信号。");
    assert.deepEqual(extracted.alerts[0].guidelines, ["注意防范雷电。", "远离高大树木。"]);
    assert.equal("issuedBy" in extracted.alerts[0], false);
    assert.equal(extracted.alerts[0].reportedAt, "2026-07-31T03:00:00.000Z");
    assert.equal("id" in extracted.alerts[0], false);
    assert.equal(alerts.length, 1);
    assert.match(alerts[0].id, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(alerts[0].areaId, "101190110");
    assert.equal(alerts[0].areaName, "建邺");
    assert.equal(alerts[0].attributionURL, "https://www.qweather.com/severe-weather/jianye-101190110.html");
    assert.equal(alerts[0].countryCode, "CN");
    assert.equal(alerts[0].description, "雷暴橙色预警");
    assert.equal(alerts[0].effectiveTime, "2026-07-31T03:00:00.000Z");
    assert.equal(alerts[0].eventOnsetTime, "2026-07-31T03:00:00.000Z");
    assert.equal(alerts[0].expireTime, "9999-12-31T23:59:59Z");
    assert.equal(alerts[0].eventSource, "CN");
    assert.equal(alerts[0].importance, "high");
    assert.equal(alerts[0].reportedAt, "2026-07-31T03:00:00.000Z");
    assert.equal(alerts[0].severity, "severe");
    assert.equal(alerts[0].source, "建邺区气象台");
    assert.deepEqual(alerts[0].responses, ["prepare", "avoid"]);
    assert.deepEqual(alerts[0].messages, [
        {
            language: "zh-CN",
            text: "预计午后将出现雷暴天气。",
        },
        {
            language: "zh-CN",
            text: "可能伴有短时强降水。",
        },
        {
            language: "zh-CN",
            text: "注意防范雷电。\n远离高大树木。",
        },
    ]);
    assert.equal(
        WeatherAlerts.Build(extracted, {
            attributionUrl,
            identifier: "jianye-101190110",
            language: "zh-CN",
            countryCode: "CN",
            eventSource: "EUMETNET",
        })[0].eventSource,
        "EUMETNET",
    );
});

test("QWeather WeatherAlertWeb returns a complete top-level slot object", async () => {
    const originalFetch = globalThis.fetch;
    let sourceUrl;
    globalThis.fetch = async input => {
        sourceUrl = new URL(input);
        return new Response(sourceHtml, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    };

    try {
        const url = "https://www.qweather.com/severe-weather/jianye-101190110.html?from=AppleWeatherService";
        const weatherAlerts = await new QWeather({ country: "CN", language: "zh-CN", latitude: "32.115", longitude: "118.814" }, "test-token").WeatherAlertWeb(url);

        assert.equal(sourceUrl.toString(), url);
        assert.deepEqual(weatherAlerts.metadata, { attributionUrl: url });
        assert.equal(weatherAlerts.detailsUrl, "https://weatherkit.apple.com/alertDetails/index.html?ids=jianye-101190110&lang=zh-CN&party=qweather");
        assert.equal(weatherAlerts.alerts.length, 1);
        assert.equal(weatherAlerts.alerts[0].areaId, "101190110");
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("QWeather HTML keeps the complete headline separate from the long alert body", () => {
    const longMessage = "许昌市气象台2026年8月12日17时50分将暴雨橙色预警信号调整为暴雨黄色预警信号，预计未来6小时仍有强降水。";
    const extracted = QWeather.ExtractWeatherAlertPage(`
        <title>建安天气预警</title>
        <h1 class="c-submenu__location">建安</h1>
        <div class="c-city-warning-events warning--yellow">
            <h3>许昌市气象台发布暴雨黄色预警</h3>
            <p>发布日期：2026-08-12T17:50:00+08:00</p>
            <p class="warning-events__txt">${longMessage}</p>
        </div>
        <div class="c-city-warning-around"></div>
    `);
    const appleAlerts = [{ description: "暴雨", phenomenon: "Other" }];

    assert.equal(extracted.alerts[0].description, "许昌市气象台发布暴雨黄色预警");
    assert.equal(extracted.alerts[0].message, longMessage);
    WeatherAlerts.mergeAlerts(appleAlerts, extracted.alerts);
    assert.equal(appleAlerts[0].description, "暴雨黄色预警");
});

test("QWeather Alert API is standardized by QWeather class", async () => {
    const originalFetch = globalThis.fetch;
    let sourceRequest;
    globalThis.fetch = async (input, init) => {
        const requestUrl = typeof input === "string" ? input : (input?.url ?? input);
        sourceRequest = { url: new URL(requestUrl), headers: new Headers(init?.headers ?? input?.headers ?? {}) };
        return new Response(JSON.stringify(qWeatherAlertAPI), { headers: { "Content-Type": "application/json" } });
    };

    try {
        let extracted;
        for (const [language, qWeatherLanguage] of [
            ["zh-CN", "zh-hans"],
            ["zh-TW", "zh-hant"],
            ["zh-hant", "zh-hant"],
            ["en-US", "en"],
            ["de", "de"],
        ]) {
            const qWeather = new QWeather({ country: "CN", language, latitude: "32.115", longitude: "118.814" }, "test-token");
            extracted = await qWeather.WeatherAlert();

            assert.equal(sourceRequest.url.toString(), `https://devapi.qweather.com/weatheralert/v1/current/32.115/118.814?lang=${qWeatherLanguage}`);
            assert.equal(sourceRequest.headers.get("X-QW-Api-Key"), "test-token");
            assert.equal(sourceRequest.headers.get("Accept"), "application/json");
        }
        assert.equal(extracted.source, "南京市气象台");
        assert.equal(extracted.areaName, "南京市");
        assert.deepEqual(extracted.metadata, { attributionUrl: "https://developer.qweather.com/attribution.html" });
        assert.equal(extracted.detailsUrl, "https://weatherkit.apple.com/alertDetails/index.html?ids=32.115,118.814&lang=de&party=QWeather");
        assert.equal(extracted.alerts.length, 1);
        assert.equal(extracted.alerts[0].areaId, "320100");
        assert.equal(extracted.alerts[0].areaName, "南京市");
        assert.equal(extracted.alerts[0].description, "南京市气象台发布高温橙色预警信号。");
        assert.equal(extracted.alerts[0].eventName, "高温");
        assert.deepEqual(extracted.alerts[0].responses, ["monitor"]);
        assert.equal(extracted.alerts[0].effectiveTime, "2026-08-02T09:48:00.000Z");
        assert.equal(extracted.alerts[0].eventOnsetTime, "2026-08-02T09:48:00.000Z");
        assert.equal(extracted.alerts[0].eventEndTime, "2026-08-03T09:48:00.000Z");
        assert.equal(extracted.alerts[0].expireTime, "2026-08-03T09:48:00.000Z");
        assert.equal(extracted.alerts[0].phenomenon, "Met");
        assert.equal(extracted.alerts[0].source, "南京市气象台");
        assert.equal(extracted.alerts[0].token, "1009");
        assert.equal(extracted.alerts[0].reportedAt, "2026-08-02T09:48:00.000Z");
        assert.equal(extracted.alerts[0].message, "南京市气象台2026年08月02日17时44分继续发布高温橙色预警信号：预计明天全市大部分地区的日最高气温可达37℃以上，请注意防暑降温。");
        assert.equal(extracted.alerts[0].standard, "");
        assert.deepEqual(extracted.alerts[0].guidelines, ["有关部门和单位按照职责落实防暑降温保障措施；", "尽量避免在高温时段进行户外活动；", "对老、弱、病、幼人群提供防暑降温指导；", "高温条件下作业人员应当缩短连续工作时间。"]);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("QWeather alert messages capitalize the first character without lowercasing acronyms", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
        const body = structuredClone(qWeatherAlertAPI);
        body.alerts[0].description = "blue warning for strong winds. These conditions are expected to last until 9:00 PM (GMT+8).";
        return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    };

    try {
        const extracted = await new QWeather({ country: "CN", language: "en-US", latitude: "31.23", longitude: "121.47" }, "test-token").WeatherAlert();
        assert.equal(extracted.alerts[0].message, "Blue warning for strong winds. These conditions are expected to last until 9:00 PM (GMT+8).");
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("QWeather event codes map to CAP phenomena", async () => {
    const originalFetch = globalThis.fetch;
    const fixtures = [
        ["1009", "Met"],
        ["1013", "Geo"],
        ["1044", "Safety"],
        ["1025", "Fire"],
        ["1024", "Health"],
        ["1029", "Env"],
        ["1046", "Transport"],
        ["1203", "Infra"],
        ["9999", "Other"],
        ["9998", "高温"],
    ];

    try {
        for (const [code, expected] of fixtures) {
            globalThis.fetch = async () => {
                const body = structuredClone(qWeatherAlertAPI);
                body.alerts[0].eventType.code = code;
                return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
            };
            const alerts = await new QWeather({ country: "CN", language: "zh-CN", latitude: "32.115", longitude: "118.814" }, "test-token").WeatherAlert();
            assert.equal(alerts.alerts[0].phenomenon, expected, code);
        }
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("all documented QWeather event codes map to CAP categories", async () => {
    const originalFetch = globalThis.fetch;
    const documentedCodeRanges = [
        [1001, 1069],
        [1071, 1082],
        [1084, 1089],
        [1201, 1219],
        [1221, 1221],
        [1241, 1251],
        [1271, 1274],
        [1601, 1610],
        [1701, 1710],
        [1801, 1805],
        [2001, 2007],
        [2029, 2033],
        [2050, 2054],
        [2070, 2085],
        [2100, 2109],
        [2111, 2111],
        [2120, 2135],
        [2150, 2150],
        [2152, 2168],
        [2190, 2193],
        [2200, 2205],
        [2207, 2221],
        [2300, 2309],
        [2311, 2328],
        [2330, 2333],
        [2341, 2341],
        [2343, 2343],
        [2345, 2346],
        [2348, 2400],
        [2409, 2409],
        [2411, 2426],
        [2501, 2502],
        [2521, 2532],
        [2550, 2554],
        [2581, 2581],
        [2601, 2620],
        [2641, 2641],
        [2713, 2713],
        [2722, 2723],
        [2743, 2743],
        [2749, 2749],
        [2751, 2753],
        [2755, 2756],
        [2791, 2797],
        [2801, 2804],
        [2839, 2853],
        [2873, 2874],
        [3101, 3107],
        [3131, 3148],
        [9999, 9999],
    ];
    const documentedCodes = documentedCodeRanges.flatMap(([start, end]) => Array.from({ length: end - start + 1 }, (_, index) => String(start + index)));
    const categories = new Set(["Geo", "Met", "Safety", "Security", "Rescue", "Fire", "Health", "Env", "Transport", "Infra", "CBRNE", "Other"]);

    globalThis.fetch = async () => {
        const body = structuredClone(qWeatherAlertAPI);
        body.alerts = documentedCodes.map((code, index) => ({
            ...body.alerts[0],
            id: `documented-event-${index}`,
            eventType: { code, name: `Event ${code}` },
        }));
        return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    };

    try {
        const alerts = await new QWeather({ country: "CN", language: "en-US", latitude: "32.115", longitude: "118.814" }, "test-token").WeatherAlert();
        assert.equal(alerts.alerts.length, documentedCodes.length);
        for (const [index, alert] of alerts.alerts.entries()) {
            assert.ok(categories.has(alert.phenomenon), `${documentedCodes[index]}: ${alert.phenomenon}`);
            assert.notEqual(alert.phenomenon, `Event ${documentedCodes[index]}`, documentedCodes[index]);
        }
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("QWeather title normalization supports translated and CAP headline grammars", () => {
    const issuedTime = "2026-08-10T00:00:00.000Z";
    const headlines = [
        ["浦东新区气象台发布暴雨橙色预警信号。", "暴雨", "暴雨橙色预警"],
        ["天津市气象台更新雷雨大风蓝色预警", "天津市气象台更新雷雨大风蓝色预警", "雷雨大风蓝色预警"],
        ["江西省气象台2026年08月13日20时45分变更暴雨橙色预警", "暴雨", "暴雨橙色预警"],
        ["Nanjing Meteorological Observatory issues a blue typhoon warning", "Typhoon", "Blue Typhoon Warning"],
        ["Pudong New Area Meteorological Observatory issued an orange rainstorm warning", "Rainstorm", "Orange Rainstorm Warning"],
        ["Severe Thunderstorm Warning issued August 10 at 2:26AM EDT until August 10 at 3:30AM EDT by NWS Grand Rapids MI", "Severe Thunderstorm Warning", "Severe Thunderstorm Warning"],
        ["Flood Watch issued August 9 at 8:34PM EDT until August 10 at 11:00AM EDT by NWS Grand Rapids MI", "Flood Watch", "Flood Watch"],
        ["Flash Flood Warning issued for Los Angeles", "Flash Flood Warning.", "Flash Flood Warning"],
        ["", "大雨警報", "大雨警報"],
        ["火山灰に関する情報", "火山灰", "火山灰に関する情報"],
    ];

    const alerts = WeatherAlerts.Build(
        {
            alerts: headlines.map(([description, eventName], index) => ({
                description,
                eventName,
                guidelines: [],
                issuedTime,
                message: description,
                phenomenon: "Met",
                reportedAt: issuedTime,
                severity: index === 0 ? "severe" : "minor",
                standard: "",
            })),
            areaName: "",
            source: "QWeather",
        },
        {
            attributionUrl: "https://www.qweather.com/",
            identifier: "title-grammar-fixtures",
            language: "en-US",
        },
    );

    assert.deepEqual(
        alerts.map(alert => alert.description),
        headlines.map(([, , expected]) => expected),
    );
});

test("localized event names select the matching provider alert", () => {
    const appleAlerts = [{ description: "Coastal Flood Advisory", phenomenon: "Other", token: "" }];
    const providerAlerts = [
        { description: "", eventName: "Flood Watch", guidelines: [], phenomenon: "Met", severity: "minor", token: "watch" },
        { description: "", eventName: "Coastal Flood Advisory", guidelines: [], phenomenon: "Met", severity: "minor", token: "advisory" },
    ];

    WeatherAlerts.mergeAlerts(appleAlerts, providerAlerts);

    assert.equal(appleAlerts[0].description, "Coastal Flood Advisory");
    assert.equal(appleAlerts[0].token, "advisory");
});

test("localized event names allow complete provider headlines to replace generic titles", () => {
    const appleAlerts = [{ description: "暴雨", phenomenon: "Other" }];
    const providerAlerts = [{ description: "许昌市气象台发布暴雨黄色预警", eventName: "暴雨黄色预警", guidelines: [], phenomenon: "Met", severity: "moderate" }];

    WeatherAlerts.mergeAlerts(appleAlerts, providerAlerts);

    assert.equal(appleAlerts[0].description, "暴雨黄色预警");
    assert.equal(appleAlerts[0].phenomenon, "Met");
});

test("QWeather HTML extracts the issuing office without its issue time for issued, updated and changed alerts", () => {
    const page = events => `
        <title>广信区 天气预警信息</title>
        <h1 class="c-submenu__location">广信区</h1>
        ${events
            .map(
                ([headline, message]) => `<div class="c-city-warning-events warning--yellow">
            <h3>${headline}</h3>
            <p>发布日期：2026-12-19T20:07+08:00</p>
            <p class="warning-events__txt">${message}</p>
        </div>`,
            )
            .join("")}
        <div class="c-city-warning-around"></div>
        <a class="data-source__txt">预警数据来源：国家预警信息发布中心</a>
    `;
    const roadIce = "广信区气象台2026年12月19日20时07分发布道路结冰黄色预警信号：预计未来12小时内，茶亭镇的部分地区可能出现道路结冰，请注意防范。";
    const gale = "上饶市气象台2026年12月19日08时33分变更大风蓝色预警信号：预计未来24小时内，阵风可达7-8级，请注意防范。";
    const geoRisk = "江西省防灾减灾救灾委办、江西省自然资源厅与江西省气象局2026年12月15日17时27分联合发布地质灾害气象风险蓝色预警：预计12月15日20时至12月19日20时：上饶市中东部和南部等地质灾害高易发区，有出现小型崩塌、滑坡、泥石流灾害的一定风险。";
    const cases = [
        // 实测和风页面标题：签发单位后紧跟签发时间。
        ["广信区气象台2026年12月19日20时07分发布道路结冰黄色预警信号。", roadIce, "广信区气象台"],
        ["上饶市气象台2026年12月19日08时33分变更大风蓝色预警信号。", gale, "上饶市气象台"],
        ["上饶市气象台更新大风蓝色预警", gale, "上饶市气象台"],
        ["建邺区气象台发布暴雨黄色预警", "预计未来6小时有强降水。", "建邺区气象台"],
        // 多部门联合发布：保留全部签发单位，去掉时间与“联合”。
        ["江西省防灾减灾救灾委办、江西省自然资源厅与江西省气象局2026年12月15日17时27分联合发布地质灾害气象风险蓝色预警", geoRisk, "江西省防灾减灾救灾委办、江西省自然资源厅与江西省气象局"],
        ["地质灾害气象风险蓝色预警", geoRisk, "江西省防灾减灾救灾委办、江西省自然资源厅与江西省气象局"],
        // 标题不含签发单位时从正文开头兜底。
        ["大风蓝色预警", gale, "上饶市气象台"],
        // 正文后文里的“发布”不是签发动作，回退到页面数据来源。
        ["大风蓝色预警", "预计未来24小时阵风可达7-8级，气象部门将适时发布最新信息。", "国家预警信息发布中心"],
    ];
    const extracted = QWeather.ExtractWeatherAlertPage(page(cases));

    assert.deepEqual(
        extracted.alerts.map(alert => alert.source),
        cases.map(([, , expected]) => expected),
    );

    const appleAlerts = [
        { description: "道路结冰", phenomenon: "Other", source: "国家预警信息发布中心" },
        { description: "大风", phenomenon: "Other", source: "国家预警信息发布中心" },
    ];
    WeatherAlerts.mergeAlerts(appleAlerts, extracted.alerts.slice(0, 2));
    assert.deepEqual(
        appleAlerts.map(alert => [alert.description, alert.source]),
        [
            ["道路结冰黄色预警", "广信区气象台"],
            ["大风蓝色预警", "上饶市气象台"],
        ],
    );
});

test("content-matched alerts replace the publication platform with the issuing office", () => {
    const merge = (appleAlert, sourceAlert) => {
        const appleAlerts = [{ description: "暴雨", phenomenon: "Other", ...appleAlert }];
        WeatherAlerts.mergeAlerts(appleAlerts, [{ description: "深圳市气象台发布暴雨黄色预警", eventName: "暴雨黄色预警", guidelines: [], severity: "moderate", ...sourceAlert }]);
        return appleAlerts[0].source;
    };

    for (const platform of ["国家预警信息发布中心", "國家預警信息發布中心", "National Early Warning Center", "QWeather", "和风天气"]) {
        assert.equal(merge({ source: platform }, { source: "深圳市气象台" }), "深圳市气象台", platform);
    }
    // 空值照常补齐；已有具体签发单位、来源只有平台名或缺失时保持不变。
    assert.equal(merge({}, { source: "深圳市气象台" }), "深圳市气象台");
    assert.equal(merge({ source: "广东省气象台" }, { source: "深圳市气象台" }), "广东省气象台");
    assert.equal(merge({ source: "国家预警信息发布中心" }, { source: "QWeather" }), "国家预警信息发布中心");
    assert.equal(merge({ source: "国家预警信息发布中心" }, {}), "国家预警信息发布中心");
    // 仅靠同序号兜底（内容不匹配）时不改写签发单位。
    assert.equal(merge({ description: "大风", source: "国家预警信息发布中心" }, { description: "深圳市气象台发布高温橙色预警", eventName: "高温橙色预警", source: "深圳市气象台" }), "国家预警信息发布中心");
});

test("updated Chinese headlines replace generic FlatBuffer titles", () => {
    const appleAlerts = [
        { description: "雷雨大风", phenomenon: "Other" },
        { description: "暴雨", phenomenon: "Other" },
    ];
    const sourceAlerts = [
        { description: "天津市气象台更新雷雨大风蓝色预警", eventName: "天津市气象台更新雷雨大风蓝色预警", guidelines: [], severity: "minor" },
        { description: "江西省气象台2026年08月13日20时45分变更暴雨橙色预警", eventName: "暴雨", guidelines: [], severity: "severe" },
    ];

    WeatherAlerts.mergeAlerts(appleAlerts, sourceAlerts);

    assert.equal(appleAlerts[0].description, "雷雨大风蓝色预警");
    assert.equal(appleAlerts[1].description, "暴雨橙色预警");
});

test("ColorfulClouds reuses its realtime cache and standardizes v2.6 alerts", async () => {
    const originalFetch = globalThis.fetch;
    let sourceRequest;
    let requestCount = 0;
    globalThis.fetch = async (input, init) => {
        requestCount++;
        const requestUrl = typeof input === "string" ? input : (input?.url ?? input);
        sourceRequest = { url: new URL(requestUrl), headers: new Headers(init?.headers ?? input?.headers ?? {}) };
        return new Response(JSON.stringify(colorfulCloudsRealtimeAPI), { headers: { "Content-Type": "application/json" } });
    };

    try {
        let extracted;
        for (const [index, [weatherKitLanguage, colorfulCloudsLanguage]] of [
            ["zh-CN", "zh_CN"],
            ["zh-TW", "zh_TW"],
            ["zh-Hant", "zh_TW"],
            ["en-US", "en_US"],
            ["en-GB", "en_GB"],
            ["ja", "ja"],
            ["de", "zh_CN"],
        ].entries()) {
            const colorfulClouds = new ColorfulClouds({ country: "CN", language: weatherKitLanguage, latitude: "39.976", longitude: "116.3176" }, "test-token");
            await colorfulClouds.CurrentWeather();
            extracted = await colorfulClouds.WeatherAlert();

            assert.equal(sourceRequest.url.toString(), `https://api.caiyunapp.com/v2.6/test-token/116.3176,39.976/realtime?lang=${colorfulCloudsLanguage}&alert=true`);
            assert.equal(sourceRequest.headers.get("Referer"), "https://caiyunapp.com/");
            assert.equal(requestCount, index + 1);
        }

        assert.equal(extracted.source, "国家预警信息发布中心");
        assert.equal(extracted.areaName, "北京市海淀区");
        assert.deepEqual(extracted.metadata, { attributionUrl: "https://www.caiyunapp.com/h5" });
        assert.equal(extracted.detailsUrl, "https://weatherkit.apple.com/alertDetails/index.html?ids=39.976,116.3176&lang=de&party=ColorfulClouds");
        assert.equal(extracted.alerts.length, 1);
        assert.equal(extracted.alerts[0].areaId, "110108");
        assert.equal(extracted.alerts[0].areaName, "北京市海淀区");
        assert.equal(extracted.alerts[0].certainty, "unknown");
        assert.equal(extracted.alerts[0].description, "海淀区气象台发布大风蓝色预警[IV/一般]");
        assert.equal(extracted.alerts[0].effectiveTime, "2021-12-28T23:25:00.000Z");
        assert.equal(extracted.alerts[0].eventOnsetTime, "2021-12-28T23:25:00.000Z");
        assert.equal(extracted.alerts[0].eventEndTime, undefined);
        assert.equal(extracted.alerts[0].expireTime, undefined);
        assert.equal(extracted.alerts[0].issuedTime, "2021-12-28T23:25:00.000Z");
        assert.equal(extracted.alerts[0].message, colorfulCloudsRealtimeAPI.result.alert.content[0].description);
        assert.equal(extracted.alerts[0].eventName, "大风");
        assert.equal(extracted.alerts[0].phenomenon, "大风");
        assert.equal(extracted.alerts[0].reportedAt, "2021-12-28T23:25:00.000Z");
        assert.equal(extracted.alerts[0].severity, "minor");
        assert.equal(extracted.alerts[0].source, "国家预警信息发布中心");
        assert.equal(extracted.alerts[0].standard, "");
        assert.equal(extracted.alerts[0].token, "0501");
        assert.equal(extracted.alerts[0].urgency, "unknown");
        assert.deepEqual(extracted.alerts[0].guidelines, []);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("only ColorfulClouds realtime requests and caches v2.6 alerts", async () => {
    const source = await readFile(new URL("../src/class/ColorfulClouds.mjs", import.meta.url), "utf8");

    assert.match(source, /\/realtime\?[^\n]*alert=true/);
    for (const endpoint of ["minutely", "hourly", "daily"]) assert.doesNotMatch(source, new RegExp(`/${endpoint}\\?[^\\n]*alert=true`), endpoint);
    assert.match(source, /switch \(body\?\.result\?\.realtime\?\.status\)[\s\S]*switch \(body\?\.result\?\.alert\?\.status\) \{\s*case "ok":\s*this\.#cache\.alert = body\.result\.alert;/);
    assert.doesNotMatch(source, /result\?\.alert\?\.status === "ok"/);
});

test("ColorfulClouds v2.6 alert codes map event names and severities", async () => {
    const originalFetch = globalThis.fetch;
    const events = [
        ["01", "台风"],
        ["02", "暴雨"],
        ["03", "暴雪"],
        ["04", "寒潮"],
        ["05", "大风"],
        ["06", "沙尘暴"],
        ["07", "高温"],
        ["08", "干旱"],
        ["09", "雷电"],
        ["10", "冰雹"],
        ["11", "霜冻"],
        ["12", "大雾"],
        ["13", "霾"],
        ["14", "道路结冰"],
        ["15", "森林火险"],
        ["16", "雷雨大风"],
        ["17", "春季沙尘天气趋势预警"],
        ["18", "沙尘"],
    ];
    const severities = [
        ["00", "unknown"],
        ["01", "minor"],
        ["02", "moderate"],
        ["03", "severe"],
        ["04", "extreme"],
    ];

    try {
        globalThis.fetch = async () => {
            const body = structuredClone(colorfulCloudsRealtimeAPI);
            const sourceAlert = body.result.alert.content[0];
            body.result.alert.content = [
                ...events.map(([eventCode], index) => ({ ...sourceAlert, alertId: `event-${eventCode}`, code: `${eventCode}01`, pubtimestamp: sourceAlert.pubtimestamp + index })),
                ...severities.map(([severityCode], index) => ({ ...sourceAlert, alertId: `severity-${severityCode}`, code: `02${severityCode}`, pubtimestamp: sourceAlert.pubtimestamp + events.length + index })),
            ];
            return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
        };
        const alerts = await new ColorfulClouds({ country: "CN", language: "zh-CN", latitude: "39.976", longitude: "116.3176" }, "test-token").WeatherAlert();
        for (const [index, [eventCode, eventName]] of events.entries()) {
            assert.equal(alerts.alerts[index].eventName, eventName, eventCode);
            assert.equal(alerts.alerts[index].phenomenon, eventName, eventCode);
        }
        for (const [index, [severityCode, severity]] of severities.entries()) {
            assert.equal(alerts.alerts[events.length + index].severity, severity, severityCode);
        }
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("ColorfulClouds v3 CAP alerts remain available through WeatherAlertV3CAP", async () => {
    const originalFetch = globalThis.fetch;
    let sourceRequest;
    globalThis.fetch = async (input, init) => {
        const requestUrl = typeof input === "string" ? input : (input?.url ?? input);
        sourceRequest = { url: new URL(requestUrl), headers: new Headers(init?.headers ?? input?.headers ?? {}) };
        return new Response(JSON.stringify(colorfulCloudsCAPAlertAPI), { headers: { "Content-Type": "application/json" } });
    };

    try {
        let extracted;
        for (const [language, colorfulCloudsLanguage] of [
            ["zh-CN", "zh_CN"],
            ["zh-TW", "zh_TW"],
            ["zh-Hant", "zh_TW"],
            ["en-US", "en_US"],
            ["en-GB", "en_GB"],
            ["ja", "ja"],
            ["de", "zh_CN"],
        ]) {
            const colorfulClouds = new ColorfulClouds({ country: "US", language, latitude: "34.05", longitude: "-118.25" }, "test-token");
            extracted = await colorfulClouds.WeatherAlertV3CAP();

            assert.equal(sourceRequest.url.toString(), `https://singer.caiyunhub.com/v3/cap_alert/location?token=test-token&longitude=-118.25&latitude=34.05&language=${colorfulCloudsLanguage}`);
            assert.equal(sourceRequest.headers.get("Referer"), "https://caiyunapp.com/");
        }

        assert.equal(extracted.source, "NWS Los Angeles/Oxnard CA");
        assert.equal(extracted.areaName, "Los Angeles");
        assert.deepEqual(extracted.metadata, { attributionUrl: "https://www.caiyunapp.com/h5" });
        assert.equal(extracted.detailsUrl, "https://weatherkit.apple.com/alertDetails/index.html?ids=34.05,-118.25&lang=de&party=ColorfulClouds");
        assert.equal(extracted.alerts.length, 1);
        assert.equal(extracted.alerts[0].areaId, "CAC037");
        assert.equal(extracted.alerts[0].areaName, "Los Angeles");
        assert.equal(extracted.alerts[0].certainty, "likely");
        assert.equal(extracted.alerts[0].description, "Flash Flood Warning issued for Los Angeles");
        assert.equal(extracted.alerts[0].effectiveTime, "2025-01-01T00:01:00.000Z");
        assert.equal(extracted.alerts[0].eventOnsetTime, "2025-01-01T00:02:00.000Z");
        assert.equal(extracted.alerts[0].eventEndTime, "2025-01-02T00:00:00.000Z");
        assert.equal(extracted.alerts[0].expireTime, "2025-01-02T00:00:00.000Z");
        assert.equal(extracted.alerts[0].issuedTime, "2025-01-01T00:00:00.000Z");
        assert.equal(extracted.alerts[0].message, "Flash flooding caused by excessive rainfall is expected.");
        assert.equal(extracted.alerts[0].eventName, "Flash Flood Warning.");
        assert.equal(extracted.alerts[0].phenomenon, "Met");
        assert.equal(extracted.alerts[0].reportedAt, "2025-01-01T00:00:00.000Z");
        assert.equal(extracted.alerts[0].severity, "severe");
        assert.equal(extracted.alerts[0].source, "NWS Los Angeles/Oxnard CA");
        assert.equal(extracted.alerts[0].standard, "");
        assert.equal(extracted.alerts[0].urgency, "immediate");
        assert.deepEqual(extracted.alerts[0].guidelines, ["Move to higher ground immediately.", "Avoid flooded roads."]);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("ColorfulClouds v3 CAP categories remain mapped to phenomena", async () => {
    const originalFetch = globalThis.fetch;
    const fixtures = [
        [[1], "Geo"],
        [[2], "Met"],
        [[3], "Safety"],
        [[4], "Security"],
        [[5], "Rescue"],
        [[6], "Fire"],
        [[7], "Health"],
        [[8], "Env"],
        [[9], "Transport"],
        [[10], "Infra"],
        [[11], "CBRNE"],
        [[12], "Other"],
        [[999], "Flash Flood Warning."],
    ];

    try {
        for (const [categories, expected] of fixtures) {
            globalThis.fetch = async () => {
                const body = structuredClone(colorfulCloudsCAPAlertAPI);
                body.alerts[0].categories = categories;
                return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
            };
            const alerts = await new ColorfulClouds({ country: "US", language: "en-US", latitude: "34.05", longitude: "-118.25" }, "test-token").WeatherAlertV3CAP();
            assert.equal(alerts.alerts[0].phenomenon, expected, categories.join(","));
        }
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("QWeather source extraction falls back to the English attribution label", () => {
    const englishHtml = sourceHtml.replace("建邺区气象台发布雷暴橙色预警信号。", "Thunderstorm orange warning.").replace("预警数据来源：国家预警信息发布中心", "Warning data source: National Early Warning Center");
    assert.equal(QWeather.ExtractWeatherAlertPage(englishHtml).source, "National Early Warning Center");
});

test("QWeather HTML extraction distinguishes CAP issuers from translated agency prefixes", () => {
    const capHtml = sourceHtml.replace("建邺区气象台发布雷暴橙色预警信号。", "Coastal Flood Advisory issued August 9 at 9:43PM PDT until August 13 at 2:00AM PDT by NWS San Francisco CA");
    const capForHtml = sourceHtml.replace("建邺区气象台发布雷暴橙色预警信号。", "Flash Flood Warning issued for Los Angeles");
    const translatedHtml = sourceHtml.replace("建邺区气象台发布雷暴橙色预警信号。", "Nanjing Meteorological Observatory issues a blue typhoon warning");
    const translatedIssuedHtml = sourceHtml.replace("建邺区气象台发布雷暴橙色预警信号。", "Pudong New Area Meteorological Observatory issued an orange rainstorm warning");

    const capAlert = QWeather.ExtractWeatherAlertPage(capHtml);
    const capForAlert = QWeather.ExtractWeatherAlertPage(capForHtml);
    const translatedAlert = QWeather.ExtractWeatherAlertPage(translatedHtml);
    const translatedIssuedAlert = QWeather.ExtractWeatherAlertPage(translatedIssuedHtml);
    const context = {
        attributionUrl: new URL("https://www.qweather.com/severe-weather/test.html"),
        countryCode: "US",
        identifier: "headline-parser-fixtures",
        language: "en-US",
    };

    assert.equal(capAlert.alerts[0].description, "Coastal Flood Advisory issued August 9 at 9:43PM PDT until August 13 at 2:00AM PDT by NWS San Francisco CA");
    assert.equal(capAlert.alerts[0].eventName, "Coastal Flood Advisory");
    assert.equal(capAlert.alerts[0].source, "NWS San Francisco CA");
    assert.equal(capForAlert.alerts[0].eventName, "Flash Flood Warning");
    assert.equal(translatedAlert.alerts[0].description, "Nanjing Meteorological Observatory issues a blue typhoon warning");
    assert.equal(translatedAlert.alerts[0].eventName, "a blue typhoon warning");
    assert.equal(translatedAlert.alerts[0].source, "Nanjing Meteorological Observatory");
    assert.equal(translatedIssuedAlert.alerts[0].eventName, "an orange rainstorm warning");
    assert.equal(translatedIssuedAlert.alerts[0].source, "Pudong New Area Meteorological Observatory");
    assert.equal(WeatherAlerts.Build(capAlert, context)[0].description, "Coastal Flood Advisory");
    assert.equal(WeatherAlerts.Build(capForAlert, context)[0].description, "Flash Flood Warning");
    assert.equal(WeatherAlerts.Build(translatedAlert, context)[0].description, "Blue Typhoon Warning");
    assert.equal(WeatherAlerts.Build(translatedIssuedAlert, context)[0].description, "Orange Rainstorm Warning");
});

test("Pages routes WeatherAlert requests through Hono before fetching QWeather", async () => {
    const originalFetch = globalThis.fetch;
    let sourceRequest;
    globalThis.fetch = async (input, init) => {
        sourceRequest = { url: new URL(input), init };
        return new Response(sourceHtml, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    };

    try {
        for (const pathname of ["/api/v1/weatherAlerts", "/weatherkit.apple.com/api/v1/weatherAlerts"]) {
            const response = await onRequest({
                request: new Request(`https://weatherkit.pages.dev${pathname}?lang=zh-CN&ids=jianye-101190110`, {
                    headers: {
                        "Accept-Language": "zh-CN",
                        Cookie: "geo=CN",
                        "User-Agent": "WeatherKitTest/1.0",
                    },
                }),
                env: {},
            });
            const body = await response.json();

            assert.equal(response.status, 200, pathname);
            assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*", pathname);
            assert.equal(response.headers.get("Cache-Control"), "max-age=0", pathname);
            assert.equal(sourceRequest.url.toString(), "https://www.qweather.com/severe-weather/jianye-101190110.html?from=AppleWeatherService", pathname);
            assert.equal(body.length, 1, pathname);
            assert.equal(body[0].attributionURL, "https://www.qweather.com/severe-weather/jianye-101190110.html", pathname);
            assert.equal(body[0].description, "雷暴橙色预警", pathname);
            assert.equal(body[0].eventSource, "CN", pathname);
            assert.equal(body[0].reportedAt, "2026-07-31T03:00:00.000Z", pathname);
            assert.equal(body[0].source, "建邺区气象台", pathname);
        }
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("Pages routes coordinate WeatherAlert identifiers through QWeather API for the default QWeatherWeb provider", async () => {
    const originalFetch = globalThis.fetch;
    let sourceRequest;
    globalThis.fetch = async (input, init) => {
        sourceRequest = { url: new URL(input), init };
        return new Response(JSON.stringify(qWeatherAlertAPI), { headers: { "Content-Type": "application/json" } });
    };

    try {
        for (const pathname of ["/api/v1/weatherAlerts", "/weatherkit.apple.com/api/v1/weatherAlerts"]) {
            const response = await onRequest({
                request: new Request(`https://weatherkit.pages.dev${pathname}?lang=zh-CN&ids=32.115,118.814`, {
                    headers: {
                        "Accept-Language": "zh-CN",
                        "User-Agent": "WeatherKitTest/1.0",
                    },
                }),
                env: {},
            });
            const body = await response.json();

            assert.equal(response.status, 200, pathname);
            assert.equal(sourceRequest.url.toString(), "https://devapi.qweather.com/weatheralert/v1/current/32.115/118.814?lang=zh-hans", pathname);
            assert.equal(body[0].description, "高温橙色预警", pathname);
            assert.equal(body[0].source, "南京市气象台", pathname);
        }
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("Pages returns an empty Apple-compatible array for native WeatherAlert identifiers", async () => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.fetch = async () => {
        fetchCount++;
        return new Response("[]", { headers: { "Content-Type": "application/json" } });
    };

    try {
        const response = await onRequest({
            request: new Request("https://weatherkit.pages.dev/api/v1/weatherAlerts?lang=zh-CN&ids=35889ee6-fa82-5f9f-8e49-fad78c4f383a"),
            env: {},
        });
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), []);
        assert.equal(fetchCount, 0);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("QWeather page URLs only parse supported paths", () => {
    assert.equal(QWeather.ParseWeatherAlertPageURL("https://www.qweather.com/severe-weather/jian'an-101180407.html?from=AppleWeatherService"), "jian'an-101180407");
    assert.equal(QWeather.ParseWeatherAlertPageURL("https://www.qweather.com//severe-weather/jianye-101190110.html?from=AppleWeatherService"), "jianye-101190110");
    assert.equal(QWeather.ParseWeatherAlertPageURL("https://www.qweather.com/en/severe-weather/jianye-101190110.html?from=AppleWeatherService"), "jianye-101190110");
    assert.equal(QWeather.ParseWeatherAlertPageURL("https://www.qweather.com/air/jianye-101190110.html"), undefined);
    assert.equal(QWeather.ParseWeatherAlertPageURL("https://www.qweather.com/severe-weather/jianye-101190110.html"), undefined);
    assert.equal(QWeather.ParseWeatherAlertPageURL("https://www.qweather.com/severe-weather/jianye-101190110.html?from=AppleWeatherService&lang=zh-CN"), undefined);
    assert.equal(QWeather.ParseWeatherAlertPageURL("https://evil.example/severe-weather/jianye-101190110.html?from=AppleWeatherService"), undefined);
    assert.equal(QWeather.BuildAppleAlertDetailsURL("jianye-101190110", "zh-CN"), "https://weatherkit.apple.com/alertDetails/index.html?ids=jianye-101190110&lang=zh-CN&party=qweather");
});

test("the request scripts return QWeather data before Apple weatherAlerts is requested", async () => {
    const originalFetch = globalThis.fetch;
    let sourceUrl;
    globalThis.fetch = async input => {
        sourceUrl = new URL(input);
        return new Response(sourceHtml, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    };

    try {
        for (const handler of [processRequest, processRequestDev]) {
            const { $response } = await handler({
                method: "GET",
                url: "https://weatherkit.apple.com/api/v1/weatherAlerts?lang=en-US&ids=jianye-101190110",
                headers: { "Accept-Language": "en-US" },
            });
            const body = JSON.parse($response.body);

            assert.equal(sourceUrl.toString(), "https://www.qweather.com/en/severe-weather/jianye-101190110.html?from=AppleWeatherService");
            assert.equal($response.status, 200);
            assert.equal($response.statusCode, 200);
            assert.equal($response.headers["Content-Type"], "application/json");
            assert.equal(body[0].attributionURL, "https://www.qweather.com/en/severe-weather/jianye-101190110.html");
            assert.equal(body[0].eventSource, "CN");
            assert.equal(body[0].reportedAt, "2026-07-31T03:00:00.000Z");
            assert.equal(body[0].source, "建邺区气象台");
            assert.equal(body[0].messages[0].language, "en-US");
        }
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("the request scripts force QWeatherWeb for page identifiers regardless of the configured provider", async () => {
    const originalArgument = globalThis.$argument;
    const originalFetch = globalThis.fetch;
    let sourceUrl;
    globalThis.fetch = async input => {
        sourceUrl = new URL(input);
        return new Response(sourceHtml, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    };

    try {
        for (const provider of ["WeatherKit", "QWeather", "ColorfulClouds"]) {
            globalThis.$argument = {
                LogLevel: "OFF",
                Storage: "Argument",
                WeatherAlerts: { Provider: provider },
            };
            for (const handler of [processRequest, processRequestDev]) {
                const { $response } = await handler({
                    method: "GET",
                    url: "https://weatherkit.apple.com/api/v1/weatherAlerts?lang=zh-CN&ids=jianye-101190110",
                    headers: { "Accept-Language": "zh-CN" },
                });

                assert.equal(sourceUrl.toString(), "https://www.qweather.com/severe-weather/jianye-101190110.html?from=AppleWeatherService", provider);
                assert.equal($response.status, 200, provider);
                assert.equal(JSON.parse($response.body)[0].description, "雷暴橙色预警", provider);
            }
        }
    } finally {
        globalThis.$argument = originalArgument;
        globalThis.fetch = originalFetch;
    }
});

test("the request scripts return an empty Apple-compatible array when the QWeather fetch fails", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
        throw new Error("QWeather unavailable");
    };

    try {
        for (const handler of [processRequest, processRequestDev]) {
            const { $response } = await handler({
                method: "GET",
                url: "https://weatherkit.apple.com/api/v1/weatherAlerts?lang=zh-CN&ids=jianye-101190110",
                headers: { "Accept-Language": "zh-CN" },
            });

            assert.equal($response.status, 200);
            assert.equal($response.statusCode, 200);
            assert.equal($response.headers["Content-Type"], "application/json");
            assert.deepEqual(JSON.parse($response.body), []);
        }
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("the request scripts route coordinate identifiers through QWeather Alert API for QWeather and QWeatherWeb", async () => {
    const originalArgument = globalThis.$argument;
    const originalFetch = globalThis.fetch;
    let sourceUrl;
    globalThis.fetch = async input => {
        sourceUrl = new URL(input);
        return new Response(JSON.stringify(qWeatherAlertAPI), { headers: { "Content-Type": "application/json" } });
    };

    try {
        for (const provider of ["QWeather", "QWeatherWeb"]) {
            globalThis.$argument = {
                API: { QWeather: { Host: "devapi.qweather.com", Token: "qweather-token" } },
                LogLevel: "OFF",
                Storage: "Argument",
                WeatherAlerts: { Provider: provider },
            };
            for (const handler of [processRequest, processRequestDev]) {
                const { $response } = await handler({
                    method: "GET",
                    url: "https://weatherkit.apple.com/api/v1/weatherAlerts?lang=zh-CN&ids=32.115,118.814",
                    headers: { "Accept-Language": "zh-CN" },
                });
                const body = JSON.parse($response.body);

                assert.equal(sourceUrl.toString(), "https://devapi.qweather.com/weatheralert/v1/current/32.115/118.814?lang=zh-hans", provider);
                assert.equal($response.status, 200, provider);
                assert.equal($response.statusCode, 200, provider);
                assert.equal($response.headers["Content-Type"], "application/json", provider);
                assert.equal(body[0].description, "高温橙色预警", provider);
                assert.equal(body[0].source, "南京市气象台", provider);
            }
        }
    } finally {
        globalThis.$argument = originalArgument;
        globalThis.fetch = originalFetch;
    }
});

test("the request scripts route coordinate identifiers through configured ColorfulClouds v2.6 alerts", async () => {
    const originalArgument = globalThis.$argument;
    const originalFetch = globalThis.fetch;
    let sourceUrl;
    globalThis.$argument = {
        API: { ColorfulClouds: { Token: "colorful-token" } },
        LogLevel: "OFF",
        Storage: "Argument",
        WeatherAlerts: { Provider: "ColorfulClouds" },
    };
    globalThis.fetch = async input => {
        sourceUrl = new URL(input);
        return new Response(JSON.stringify(colorfulCloudsRealtimeAPI), { headers: { "Content-Type": "application/json" } });
    };

    try {
        for (const handler of [processRequest, processRequestDev]) {
            const { $response } = await handler({
                method: "GET",
                url: "https://weatherkit.apple.com/api/v1/weatherAlerts?lang=zh-CN&country=CN&ids=32.115,118.814",
                headers: { "Accept-Language": "zh-CN" },
            });
            const body = JSON.parse($response.body);

            assert.equal(sourceUrl.toString(), "https://api.caiyunapp.com/v2.6/colorful-token/118.814,32.115/realtime?lang=zh_CN&alert=true");
            assert.equal($response.status, 200);
            assert.equal($response.statusCode, 200);
            assert.equal($response.headers["Content-Type"], "application/json");
            assert.equal(body[0].attributionURL, "https://www.caiyunapp.com/h5");
            assert.equal(body[0].description, "大风蓝色预警");
            assert.equal(body[0].source, "国家预警信息发布中心");
        }
    } finally {
        globalThis.$argument = originalArgument;
        globalThis.fetch = originalFetch;
    }
});

test("the request scripts return an empty Apple-compatible array for coordinate identifiers when WeatherKit is selected", async () => {
    const originalArgument = globalThis.$argument;
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.$argument = {
        LogLevel: "OFF",
        Storage: "Argument",
        WeatherAlerts: { Provider: "WeatherKit" },
    };
    globalThis.fetch = async () => {
        fetchCount++;
        return new Response("[]", { headers: { "Content-Type": "application/json" } });
    };

    try {
        for (const handler of [processRequest, processRequestDev]) {
            const { $response } = await handler({
                method: "GET",
                url: "https://weatherkit.apple.com/api/v1/weatherAlerts?lang=zh-CN&ids=32.115,118.814",
                headers: {},
            });

            assert.equal($response.status, 200);
            assert.deepEqual(JSON.parse($response.body), []);
        }
        assert.equal(fetchCount, 0);
    } finally {
        globalThis.$argument = originalArgument;
        globalThis.fetch = originalFetch;
    }
});

test("the request scripts return an empty Apple-compatible array for non-QWeather identifiers", async () => {
    for (const handler of [processRequest, processRequestDev]) {
        const { $response } = await handler({
            method: "GET",
            url: "https://weatherkit.apple.com/api/v1/weatherAlerts?lang=zh-CN&ids=35889ee6-fa82-5f9f-8e49-fad78c4f383a",
            headers: {},
        });
        assert.equal($response.status, 200);
        assert.deepEqual(JSON.parse($response.body), []);
    }
});

test("the request scripts only intercept the exact WeatherAlert pathname", async () => {
    for (const handler of [processRequest, processRequestDev]) {
        const { $response } = await handler({
            method: "GET",
            url: "https://weatherkit.apple.com/api/v1/weatherAlerts/extra?lang=zh-CN&ids=jianye-101190110",
            headers: {},
        });
        assert.equal($response, undefined);
    }
});

test("source alerts without an Apple counterpart are appended only when requested", () => {
    const issuedTime = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const sourceAlerts = () => [
        { description: "杭州市余杭区气象台发布低温橙色预警", eventName: "低温橙色预警", guidelines: ["注意防寒保暖。"], issuedTime, message: "预计明天早晨最低气温将下降到-5℃以下。", severity: "severe", source: "杭州市余杭区气象台" },
        { description: "杭州市余杭区气象台发布道路结冰黄色预警", eventName: "道路结冰黄色预警", guidelines: [], issuedTime, severity: "moderate", source: "杭州市余杭区气象台" },
    ];
    const appleAlert = () => ({
        attributionUrl: "https://www.qweather.com/severe-weather/yuhang-101210106.html?from=AppleWeatherService",
        countryCode: "CN",
        description: "道路结冰",
        detailsUrl: "https://www.qweather.com/severe-weather/yuhang-101210106.html?from=AppleWeatherService",
        eventSource: "CN",
        expireTime: 1_900_000_000,
        id: "3c9fabb5-4d8e-3d1a-9579-bc3c5b050c1f",
        issuedTime: 1_800_000_000,
        phenomenon: "Other",
        severity: "MODERATE",
        source: "国家预警信息发布中心",
    });

    // 默认行为不变：不新增。
    const untouched = [appleAlert()];
    WeatherAlerts.mergeAlerts(untouched, sourceAlerts());
    assert.equal(untouched.length, 1);

    const appleAlerts = [appleAlert()];
    WeatherAlerts.mergeAlerts(appleAlerts, sourceAlerts(), { append: true, identifier: "yuhang-101210106" });
    assert.deepEqual(
        appleAlerts.map(alert => [alert.description, alert.source]),
        [
            ["道路结冰黄色预警", "杭州市余杭区气象台"],
            ["低温橙色预警", "杭州市余杭区气象台"],
        ],
    );
    const appended = appleAlerts[1];
    assert.equal(appended.severity, "SEVERE");
    assert.equal(appended.importance, "HIGH");
    assert.equal(appended.countryCode, "CN");
    assert.equal(appended.detailsUrl, appleAlerts[0].detailsUrl);
    assert.equal(appended.attributionUrl, appleAlerts[0].attributionUrl);
    assert.equal(appended.issuedTime, Math.trunc(new Date(issuedTime).getTime() / 1000));
    assert.ok(appended.expireTime > Date.now() / 1000);
    assert.notEqual(appended.id, appleAlerts[0].id);
    // 与详情页 Build 生成的 id 一致。
    const details = WeatherAlerts.Build({ alerts: sourceAlerts(), areaName: "余杭区", source: "" }, { attributionUrl: "https://example.com", identifier: "yuhang-101210106", language: "zh-CN" });
    assert.equal(appended.id, details[0].id);

    // 再合并一次不会重复追加：已追加的条目能与来源匹配。
    WeatherAlerts.mergeAlerts(appleAlerts, sourceAlerts(), { append: true, identifier: "yuhang-101210106" });
    assert.equal(appleAlerts.length, 2);

    // Apple 之后以简称同步到同一条预警时，不再追加。
    const synced = [appleAlert(), { ...appleAlert(), description: "低温", id: "11111111-1111-3111-9111-111111111111" }];
    WeatherAlerts.mergeAlerts(synced, sourceAlerts(), { append: true });
    assert.equal(synced.length, 2);

    // 已过期的来源预警不追加。
    const expired = [appleAlert()];
    WeatherAlerts.mergeAlerts(expired, [{ ...sourceAlerts()[0], expireTime: "2020-01-01T00:00:00Z" }, sourceAlerts()[1]], { append: true });
    assert.equal(expired.length, 1);

    // Apple 一条都没有时，用传入的上下文构造。
    const empty = [];
    WeatherAlerts.mergeAlerts(empty, sourceAlerts(), { append: true, attributionUrl: "https://a.example", detailsUrl: "https://d.example" });
    assert.equal(empty.length, 2);
    assert.equal(empty[0].detailsUrl, "https://d.example");
});

test("alert details shell declares its color scheme before the stylesheet loads", async () => {
    const { Response: handle } = await import("../src/process/Response.mjs");
    const { Response: handleDev } = await import("../src/process/Response.dev.mjs");
    const shell = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Weather Alert</title><link href="weather_alert.css" rel="stylesheet"></head><body><div id="content-frame"></div></body></html>';
    const request = { headers: {}, url: "https://weatherkit.apple.com/alertDetails/index.html?ids=yuhang-101210106&lang=zh-CN&party=qweather" };
    const previousRequest = globalThis.$request;
    const previousArgument = globalThis.$argument;
    globalThis.$argument = { LogLevel: "OFF", Storage: "Argument" };
    try {
        for (const handler of [handle, handleDev]) {
            globalThis.$request = request;
            const response = await handler(request, { status: 200, headers: { "Content-Type": "text/html", "Content-Length": String(shell.length), "Last-Modified": "Thu, 19 Nov 2026 20:17:49 GMT", "Cache-Control": "max-age=86400" }, body: shell });
            assert.equal(response.body, shell.replace("<head>", '<head><meta name="color-scheme" content="light dark">'));
            assert.deepEqual(Object.keys(response.headers), ["Content-Type", "Cache-Control"]);
            // 已声明时不重复插入，头也不动。
            const again = await handler(request, { status: 200, headers: { "Content-Type": "text/html", "Content-Length": "1" }, body: response.body });
            assert.equal(again.body, response.body);
            assert.equal(again.headers["Content-Length"], "1");
            // 其他页面与空正文原样返回。
            const other = await handler({ headers: {}, url: "https://weatherkit.apple.com/alertDetails/other.html" }, { status: 200, headers: { "Content-Type": "text/html" }, body: shell });
            assert.equal(other.body, shell);
            const empty = await handler(request, { status: 304, headers: { "Content-Type": "text/html" } });
            assert.equal(empty.body, undefined);
        }
        for (const handler of [processRequest, processRequestDev]) {
            const outgoing = { method: "GET", url: request.url, headers: { "If-Modified-Since": "Thu, 19 Nov 2026 20:17:49 GMT", "If-None-Match": '"x"', Accept: "text/html" } };
            globalThis.$request = outgoing;
            const { $request: forwarded, $response: mocked } = await handler(outgoing);
            assert.equal(mocked, undefined);
            assert.deepEqual(Object.keys(forwarded.headers), ["Accept"]);
            assert.equal(forwarded.url, request.url);
        }
    } finally {
        globalThis.$request = previousRequest;
        globalThis.$argument = previousArgument;
    }
});

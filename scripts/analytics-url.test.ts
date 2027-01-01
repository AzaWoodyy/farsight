import { expect, test } from "bun:test";
import { pathAndCampaign } from "../src/app/analytics-url";

test("a page view keeps where a visitor came from and drops the question", () => {
  expect(pathAndCampaign("https://askfarsight.com/en?q=Faker%20vs%20Chovy&utm_source=chatgpt.com#top")).toBe("https://askfarsight.com/en?utm_source=chatgpt.com");
  expect(pathAndCampaign("https://askfarsight.com/?utm_medium=social&q=Chovy&utm_source=reddit&utm_term=x")).toBe("https://askfarsight.com/?utm_source=reddit&utm_medium=social");
  expect(pathAndCampaign("https://askfarsight.com/?q=Faker&googsrc=ai&utm_source=google")).toBe("https://askfarsight.com/?utm_source=google&googsrc=ai");
  expect(pathAndCampaign("https://askfarsight.com/en?googsrc=1")).toBe("https://askfarsight.com/en?googsrc=1");
  expect(pathAndCampaign("https://askfarsight.com/comment-ca-marche?q=Faker")).toBe("https://askfarsight.com/comment-ca-marche");
});

// scrape the fish database for metadata on our fish species
const axios = require("axios");
const { parse } = require("node-html-parser");
const fs = require("fs");

const URI_SPECIES_URL = "https://web.uri.edu/fishtrawl/species/";
const FISHBASE_URL = "https://www.fishbase.us";

const getFishData = (name, href) => {
  axios
    .get(href)
    .then((r) => {
      const $fish = parse(r.data);
      const sciName = ($fish.querySelector("#ss-sciname")?.text ?? "")
        .split("(", 1)[0]
        .trim();

      // try again if this one failed
      if (sciName === "") {
        console.log("retrying ", name);
        getFishData(name, href);
        return;
      }

      let photoUrl = FISHBASE_URL;
      const photoSrc = $fish
        .querySelector("#ss-photo img")
        ?.getAttribute("src");
      if (photoSrc) {
        photoUrl += photoSrc;
      } else {
        photoUrl += $fish
          .querySelector("#ss-photo-full img")
          ?.getAttribute("src");
      }
      const sections = $fish.querySelectorAll("#ss-main > h1,form");
      const sectionData = {
        Classification: "",
        Environment: "",
        Distribution: "",
        "Short description": "",
        Biology: "",
        "Life cycle": "",
        IUCN: "",
      };
      sections.forEach((section) => {
        const header = section.text.trim();
        const next = section.nextElementSibling;
        const text = (
          next?.tagName === "DIV" && next.classList.contains("smallSpace")
            ? next.text
            : ""
        )
          .trim()
          .replaceAll(/\(Ref[s]?\. [0-9, ]+\)/g, "")
          .replaceAll(/\t+/g, "");
        Object.keys(sectionData).forEach((key) => {
          if (header.startsWith(key)) {
            sectionData[key] = text.replaceAll(/\n/g, " ");
          }
        });
        // further parse classification
        if (header.startsWith("Classification")) {
          const texts = text
            .split("\n")
            .map((t) => {
              const parts = t.split(":");
              const res = {};
              if (parts.length === 1) {
                res["Classification"] = t;
              } else if (parts.length === 2) {
                res[parts[0]] = parts[1];
              } else {
                res[parts[0]] = parts.slice(1).join(":");
              }
              return res;
            })
            .reduce(
              (accumulator, currentValue) => ({
                ...accumulator,
                ...currentValue,
              }),
              {}
            );
          sectionData["Classification"] = texts;
        }
      });

      // IUCN status is too weird - handling as a one off
      sectionData["IUCN"] = $fish
        .querySelectorAll(
          "div.sleft.sonehalf > div.smallSpace > span > span > a"
        )
        .map((a) => a.text)
        .join("")
        .trim();

      const data = { href, name, sciName, photoUrl, sectionData };
      const dataStr = JSON.stringify(data).replaceAll(/\s+/g, " ");
      fs.writeFileSync(`data/fish/${name}.json`, dataStr);
      console.log(name);
    })
    .catch((e) => console.log(e));
};

axios
  .get(URI_SPECIES_URL)
  .then((res) => {
    const $ = parse(res.data);
    const tableRows = $.querySelectorAll("table.aligncenter tr");
    tableRows.forEach((row) => {
      const cells = row.querySelectorAll("td");
      if (cells.length === 2) {
        const name = cells[0].text.trim();
        const link = row.querySelector("a");
        if (link) {
          const href = link.getAttribute("href");
          getFishData(name, href);
        } else if (name && name !== "COMMON NAME") {
          const data = { name, sciName: cells[1].text };
          fs.writeFileSync(`data/fish/${name}.json`, JSON.stringify(data));
          console.log(name);
        }
      }
    });
  })
  .catch((e) => console.log(e));

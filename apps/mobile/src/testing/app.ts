import { act, fireEvent, within } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";

const LONGER_THAN_A_MESSAGE = 10_000;

export const openApp = (initialUrl = "/") =>
  renderRouter("./src/app", { initialUrl });

export function inTab(title: "Homes" | "Saved" | "Account") {
  const [tab] = screen.container.queryAll(({ props }) => props.title === title);
  if (!tab) throw new Error(`There is no tab ${title}`);
  return within(tab);
}

export const press = async (
  role: "button" | "link" | "radio",
  name: string | RegExp,
  where: Pick<typeof screen, "findByRole"> = screen,
) => fireEvent.press(await where.findByRole(role, { name }));

export const pause = (ms = 300) =>
  act(async () => jest.advanceTimersByTimeAsync(ms));

export const waitForMessageToGo = () => pause(LONGER_THAN_A_MESSAGE);

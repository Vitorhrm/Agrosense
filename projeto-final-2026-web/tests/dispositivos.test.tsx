import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DeviceSetupPreview, DeviceSetupSection } from "../src/components/DeviceSetupSection";

afterEach(cleanup);

function renderSection() {
  const onAddAccessPoint = vi.fn();
  const onAddStation = vi.fn();
  render(<DeviceSetupSection onAddAccessPoint={onAddAccessPoint} onAddStation={onAddStation} />);
  return { onAddAccessPoint, onAddStation };
}

it("U01 orienta a configurar o AP primeiro", () => {
  renderSection();
  expect(screen.getByRole("region", { name: "Dispositivos" }).textContent)
    .toContain("Configure primeiro o AP");
});

it("U02 chama somente o callback de Access Point", () => {
  const callbacks = renderSection();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar Access Point" }));
  expect(callbacks.onAddAccessPoint).toHaveBeenCalledTimes(1);
  expect(callbacks.onAddStation).not.toHaveBeenCalled();
});

it("U03 chama somente o callback de Station", () => {
  const callbacks = renderSection();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar Station" }));
  expect(callbacks.onAddStation).toHaveBeenCalledTimes(1);
  expect(callbacks.onAddAccessPoint).not.toHaveBeenCalled();
});

it("U04 representa Access Point e a busca de APs", () => {
  render(<DeviceSetupPreview type="access-point" />);
  expect(screen.getByText("Access Point (AP)").textContent).toBe("Access Point (AP)");
  expect(screen.getByText(/buscará APs próximos/)).toBeTruthy();
});

it("U05 representa Station e a busca de estações", () => {
  render(<DeviceSetupPreview type="station" />);
  expect(screen.getByText("Station").textContent).toBe("Station");
  expect(screen.getByText(/buscará estações próximos/)).toBeTruthy();
});

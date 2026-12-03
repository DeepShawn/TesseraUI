/// <reference types="vite/client" />

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

// TesseraUI 的 Web 运行时（platforms/web/dist/tessera.js）是不带类型的 ES 模块：这里只写应用用到的部分。
declare module "@tessera/tessera.js" {
  export type Design = "tessera" | "liquid" | "fusion";
  export type Shape = "tile" | "round" | "flow";
  export type Material = "solid" | "glass" | "liquid-glass";
  const Tessera: {
    init(root?: Element | Document): void;
    setDesign(design: Design, options?: { force?: boolean; preset?: boolean; material?: Material }): { design: Design; shape: Shape; material: Material };
    setShape(shape: Shape, options?: { force?: boolean }): Shape;
    setMaterial(material: Material): void;
    setTheme(theme: "system" | "light" | "dark"): void;
    setContrast(more: boolean): void;
    openDialog(dialog: HTMLDialogElement): void;
    closeDialog(dialog: HTMLDialogElement): Promise<void>;
    toast(message: string, options?: { type?: "success" | "error" | "warning" | "info" }): void;
    confirm(options: { title: string; message?: string; confirmText?: string; cancelText?: string; danger?: boolean }): Promise<boolean>;
    flowCapable(): boolean;
    DESIGN_PRESETS: Record<Design, { shape: Shape; material: Material }>;
  };
  export default Tessera;
}

// LiquidUI 的 Vue 组件（platforms/web/dist/liquid-ui.js）：组件按 props 使用，这里不逐个声明类型。
declare module "liquid-ui" {
  import type { Component } from "vue";
  export const Button: Component, Checkbox: Component, Dialog: Component, Glass: Component, Input: Component, Menu: Component,
    Progress: Component, RadioGroup: Component, SearchField: Component, SegmentedControl: Component, Sheet: Component,
    Slider: Component, Spinner: Component, Stepper: Component, Switch: Component, TabBar: Component, Toolbar: Component,
    Select: Component, Modal: Component;
}
declare const __APP_VERSION__: string;

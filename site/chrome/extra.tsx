// Code that loads after the page (the palette, the menus) and may not arrive: the connection dropped,
// or the tab stayed open across a release. The page stays as it is and says so.
import { Component, type ReactNode } from "react";
import { toast } from "../toast";

export class Extra extends Component<{ onFail: () => void; fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    toast("That didn't load. Reload the page to get the current version.");
    this.props.onFail();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

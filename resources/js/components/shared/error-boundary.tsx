import { Component, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  /** What stands in for the part that broke. */
  fallback: ReactNode;
  /** Another value gives the children a new try, for example the address of the next page. */
  resetKey?: string;
};

type State = { failed: boolean; resetKey?: string };

/** Keeps an error in one part of a page from taking the rest along. React logs the error itself. */
export default class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  static getDerivedStateFromProps({ resetKey }: Props, state: State): State | null {
    return resetKey === state.resetKey ? null : { failed: false, resetKey };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

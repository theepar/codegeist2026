import React from 'react';

export class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('NEXUS could not render this page', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="page crash">
        <section className="empty-state" role="alert">
          <h2>This page could not be shown</h2>
          <p>Your Jira data was not changed. Reload the page to try again.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
        </section>
      </main>
    );
  }
}

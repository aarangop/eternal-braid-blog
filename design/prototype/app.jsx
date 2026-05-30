// app.jsx — composes the design canvas with all sections/artboards.
// Final, frozen direction: Moss & Amber, 640 column, 19px body.

function App() {
  return (
    <DesignCanvas>
      <DCSection
        id="design-system"
        title="Design system"
        subtitle="Type, palette (light + dark), components, motif">

        <DCArtboard id="type" label="Type specimen · EB Garamond + Plex Mono" width={1100} height={780}>
          <TypeSpecimen />
        </DCArtboard>

        <DCArtboard id="pal-moss-light" label="Moss & Amber · Light" width={780} height={780}>
          <PaletteArtboard palette="moss" theme="light" />
        </DCArtboard>
        <DCArtboard id="pal-moss-dark" label="Moss & Amber · Dark" width={780} height={780}>
          <PaletteArtboard palette="moss" theme="dark" />
        </DCArtboard>

        <DCArtboard id="components" label="Components &amp; motif" width={1100} height={780}>
          <ComponentsArtboard />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="wireframes"
        title="Wireframes"
        subtitle="Low-fi: structure only.">

        <DCArtboard id="wf-landing" label="Landing · structure" width={1100} height={1000}>
          <WireframeLanding />
        </DCArtboard>
        <DCArtboard id="wf-post" label="Post · structure" width={1100} height={1000}>
          <WireframePost />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="prototype"
        title="Prototype"
        subtitle="Landing → post. Live. Click a title to enter the post.">

        <DCArtboard id="landing" label="Landing · live" width={1200} height={1400}>
          <LandingB />
        </DCArtboard>

        <DCArtboard id="post-light" label="Post page · light" width={1200} height={1700}>
          <PostView post={SAMPLE_POST} onBack={() => {}} theme="light" onTheme={() => {}} />
        </DCArtboard>

        <DCArtboard id="post-dark" label="Post page · dark" width={1200} height={1700}>
          <PostView post={SAMPLE_POST} onBack={() => {}} theme="dark" onTheme={() => {}} />
        </DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

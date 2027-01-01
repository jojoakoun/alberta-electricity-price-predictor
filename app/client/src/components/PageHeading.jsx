export function PageHeading({ title, description, eyebrow, children }) {
  return (
    <header className="ww-page-heading">
      <div>
        {eyebrow && <p className="product-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </header>
  );
}

export function Icon({ name }: { name: string }) {
  return <i className={`ic i-${name}`} aria-hidden="true" />;
}

export function Stars({ count }: { count: number }) {
  return (
    <span className="stars">
      {Array.from({ length: count }, (_, index) => (
        <Icon key={index} name="star" />
      ))}
    </span>
  );
}

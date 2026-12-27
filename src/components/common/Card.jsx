export function Card({ children, hover = false, className = '', ...props }) {
  return (
    <div className={`card ${hover ? 'card-hover' : ''} ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, action, children, className = '' }) {
  return (
    <div className={`card-header ${className}`.trim()}>
      {title ? <h2 className="card-title">{title}</h2> : children}
      {action && <div>{action}</div>}
    </div>
  );
}

export function CardBody({ children, className = '', style }) {
  return (
    <div className={`card-body ${className}`.trim()} style={style}>
      {children}
    </div>
  );
}

export function CardFooter({ children, className = '' }) {
  return <div className={`card-footer ${className}`.trim()}>{children}</div>;
}

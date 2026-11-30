import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  children: ReactNode;
}

export default function Card({ title, children }: CardProps) {
  return (
    <div className="card shadow-sm">
      <div className="card-body">
        {title && <h5 className="card-title mb-3">{title}</h5>}
        {children}
      </div>
    </div>
  );
}

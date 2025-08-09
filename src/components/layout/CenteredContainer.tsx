

type CenteredContainerProps = {
  children: React.ReactNode;
  className?: string;
};

export function CenteredContainer({ children, className = "" }: CenteredContainerProps) {
  return (
    <div className={`max-w-2xl mx-auto px-4 ${className}`}>
      {children}
    </div>
  );
}
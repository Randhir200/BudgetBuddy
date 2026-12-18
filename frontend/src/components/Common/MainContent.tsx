import React from "react";

interface MainContentProps {
  children: React.ReactNode;
  mobile?: boolean;
}

const MainContent: React.FC<MainContentProps> = ({ children, mobile = false }) => {
  return (
    <div style={{ width: '100%', maxWidth: 1600, minWidth: 0, margin: '10px auto', padding: mobile ? '0 12px calc(88px + env(safe-area-inset-bottom))' : '0 16px 24px', boxSizing: 'border-box', overflowX: 'hidden' }}>
      {children}
    </div>
  );
};

export default MainContent;

import React from "react";

interface MainContentProps {
  children: React.ReactNode;
  mobile?: boolean;
}

const MainContent: React.FC<MainContentProps> = ({ children, mobile = false }) => {
  return (
    <div style={{ width: '100%', maxWidth: 1600, minWidth: 0, margin: '0 auto', padding: mobile ? '0 12px 16px' : '0 16px 24px', boxSizing: 'border-box', overflowX: 'hidden' }}>
      {children}
    </div>
  );
};

export default MainContent;

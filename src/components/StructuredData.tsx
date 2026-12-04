import React from 'react';

interface StructuredDataProps {
  type: 'Product' | 'FAQPage' | 'WebPage' | 'Article' | 'BreadcrumbList' | 'SoftwareApplication' | 'HowTo' | 'ItemList' | 'Dataset' | 'CollectionPage';
  data: Record<string, unknown>;
}

const StructuredData: React.FC<StructuredDataProps> = ({ type, data }) => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": type,
    ...data
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        // Escape "<" so a value containing "</script>" (monitor names come
        // from the backend) cannot close the tag and inject markup.
        __html: JSON.stringify(structuredData, null, 2).replace(/</g, '\u003c'),
      }}
    />
  );
};

export default StructuredData;

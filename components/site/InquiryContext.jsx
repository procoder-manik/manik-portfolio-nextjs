/* Tells the quick contact widget what this page is about, so an inquiry arrives with it already selected. */
export default function InquiryContext({ type, name, category }) {
  if (!name) return null;
  return <div hidden data-inquiry-type={type} data-inquiry-name={name} data-inquiry-category={category || ''} />;
}

import { Download } from "lucide-react";
import { useState } from "react";
import { dateOnly, labelize } from "../../components/account/account-format";
import { EmptyState, QueryState, Section } from "../../components/account/account-ui";
import {
  getApiErrorMessage,
  useGetDocumentUrlMutation,
  useGetDocumentsQuery,
  type BrokerDocumentType,
} from "../../redux/api/broker-api";

const documentTypes: { value: "" | BrokerDocumentType; label: string }[] = [
  { value: "", label: "All documents" },
  { value: "account_statement", label: "Account statements" },
  { value: "trade_confirmation", label: "Trade confirmations" },
  { value: "tax_statement", label: "Tax documents" },
  { value: "account_application", label: "Account application" },
  { value: "crypto_account_statement", label: "Crypto statements" },
  { value: "options_application", label: "Options application" },
];

export const AccountDocuments = ({ accountId }: { accountId: string }) => {
  const [type, setType] = useState<"" | BrokerDocumentType>("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const { data: documents = [], isLoading, isFetching, error } = useGetDocumentsQuery({
    accountId,
    type: type || undefined,
    start: start || undefined,
    end: end || undefined,
  });
  const [getDocumentUrl] = useGetDocumentUrlMutation();
  const [downloadingId, setDownloadingId] = useState<string>();
  const [downloadError, setDownloadError] = useState<string>();

  const download = async (documentId: string) => {
    // Open the tab synchronously so pop-up blockers allow it, then point it at the file.
    const tab = window.open("", "_blank");
    setDownloadingId(documentId);
    setDownloadError(undefined);
    try {
      const url = await getDocumentUrl({ accountId, documentId }).unwrap();
      if (tab) tab.location.href = url;
      else window.location.assign(url);
    } catch (error) {
      tab?.close();
      setDownloadError(getApiErrorMessage(error));
    } finally {
      setDownloadingId(undefined);
    }
  };

  return (
    <Section eyebrow="Statements & tax" title="Documents" className="span-2">
      <div className="account-filters">
        <select value={type} onChange={(event) => setType(event.target.value as typeof type)} aria-label="Document type">
          {documentTypes.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <label className="account-muted">
          From <input type="date" value={start} max={end || undefined} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label className="account-muted">
          To <input type="date" value={end} min={start || undefined} onChange={(event) => setEnd(event.target.value)} />
        </label>
        {isFetching && !isLoading && <span className="account-muted">Updating…</span>}
      </div>
      {downloadError && <p className="error-message" role="alert">{downloadError}</p>}
      <QueryState isLoading={isLoading} error={error} loadingText="Loading documents…">
        {documents.length === 0 ? (
          <EmptyState>
            No documents {type || start || end ? "match these filters" : "yet. Statements appear after your first month"}.
          </EmptyState>
        ) : (
          <div className="account-table-wrap">
            <table className="account-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Document</th>
                  <th>Type</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {documents.map((document) => (
                  <tr key={document.id}>
                    <td>{dateOnly(document.date)}</td>
                    <td className="wrap">{document.name || labelize(document.type)}</td>
                    <td>
                      {labelize(document.type)}
                      {document.sub_type && <small>{labelize(document.sub_type)}</small>}
                    </td>
                    <td className="num">
                      <button
                        type="button"
                        className="account-link"
                        disabled={downloadingId === document.id}
                        onClick={() => download(document.id)}
                      >
                        <Download size={12} /> {downloadingId === document.id ? "Opening…" : "Download"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </Section>
  );
};

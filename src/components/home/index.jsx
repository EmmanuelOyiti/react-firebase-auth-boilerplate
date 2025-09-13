import React, { useState, useEffect } from "react";
import { auth, app } from "../../firebase/firebase"; // import from your firebase.js
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  doc,
  updateDoc,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import {
  signInAnonymously,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { Check, MoreHorizontal } from "lucide-react";

const App = () => {
  const [db, setDb] = useState(null);
  const [user, setUser] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [view, setView] = useState("user"); // 'user' or 'staff'
  const [newTicketTitle, setNewTicketTitle] = useState("");
  const [newTicketDescription, setNewTicketDescription] = useState("");
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);

  // 🔹 Initialize Firestore + Auth
  useEffect(() => {
    const firestore = getFirestore(app);
    setDb(firestore);

    const unsubscribeAuth = onAuthStateChanged(auth, async (authUser) => {
      if (authUser) {
        setUser(authUser);
      } else {
        // fallback to anonymous sign-in
        await signInAnonymously(auth);
      }
      setIsAuthReady(true);
    });

    return () => unsubscribeAuth();
  }, []);

  // 🔹 PWA: Register service worker + manifest
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      const registerServiceWorker = async () => {
        try {
          const registration = await navigator.serviceWorker.register(
            "/service-worker.js",
            { scope: "/" }
          );
          console.log("✅ Service Worker registered:", registration.scope);
        } catch (error) {
          console.error("❌ Service Worker registration failed:", error);
        }
      };
      registerServiceWorker();

      // Add manifest dynamically (in case index.html is missing it)
      const manifestLink = document.createElement("link");
      manifestLink.rel = "manifest";
      manifestLink.href = "/manifest.json";
      document.head.appendChild(manifestLink);
    }
  }, []);

  // 🔹 Listen for real-time tickets
  useEffect(() => {
    if (db && user && isAuthReady) {
      setLoading(true);
      const ticketsRef = collection(db, "tickets");
      let q;

      if (view === "user") {
        q = query(
          ticketsRef,
          where("submitterId", "==", user.uid),
          orderBy("createdAt", "desc")
        );
      } else {
        q = query(ticketsRef, orderBy("createdAt", "desc"));
      }

      const unsubscribeTickets = onSnapshot(
        q,
        (snapshot) => {
          const fetchedTickets = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setTickets(fetchedTickets);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching tickets:", error);
          setLoading(false);
        }
      );

      return () => unsubscribeTickets();
    }
  }, [db, user, isAuthReady, view]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const handleViewChange = (newView) => {
    setView(newView);
    setTickets([]);
  };

  const handleNewTicketSubmit = async (e) => {
    e.preventDefault();
    if (!newTicketTitle || !newTicketDescription) return;

    try {
      await addDoc(collection(db, "tickets"), {
        title: newTicketTitle,
        description: newTicketDescription,
        submitterId: user.uid,
        status: "Open",
        createdAt: serverTimestamp(),
      });
      setNewTicketTitle("");
      setNewTicketDescription("");
    } catch (e) {
      console.error("Error adding document: ", e);
    }
  };

  const updateTicketStatus = async (ticketId, newStatus) => {
    try {
      const ticketRef = doc(db, "tickets", ticketId);
      await updateDoc(ticketRef, { status: newStatus });
    } catch (e) {
      console.error("Error updating document: ", e);
    }
  };

  const renderTicketStatus = (status) => {
    switch (status) {
      case "Open":
        return (
          <div className="text-sm px-2 py-1 bg-red-100 text-red-700 rounded-full flex items-center gap-1">
            <MoreHorizontal size={14} /> Open
          </div>
        );
      case "Closed":
        return (
          <div className="text-sm px-2 py-1 bg-green-100 text-green-700 rounded-full flex items-center gap-1">
            <Check size={14} /> Closed
          </div>
        );
      default:
        return (
          <div className="text-sm px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
            Unknown
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800 p-8 flex flex-col items-center">
      {isAuthReady && user && (
        <div className="w-full max-w-4xl text-2xl font-bold pt-4 pb-8 text-center text-blue-800">
          Hello, {user.displayName || user.email || "Anonymous"}, welcome
        </div>
      )}
      <div className="w-full max-w-4xl bg-white shadow-xl rounded-2xl p-8">
        <header className="flex justify-between items-center mb-6 border-b pb-4">
          <h1 className="text-4xl font-extrabold text-blue-600">IT Helpdesk</h1>
          <div className="flex items-center gap-4">
            {user && (
              <span className="bg-gray-100 text-gray-500 rounded-full text-xs px-3 py-1 font-mono">
                UserID: {user.uid}
              </span>
            )}
            <button
              onClick={handleSignOut}
              className="px-4 py-2 bg-red-500 text-white rounded-full font-semibold hover:bg-red-600 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </header>

        {isAuthReady && (
          <div className="mb-8">
            <div className="flex gap-4 mb-6">
              <button
                onClick={() => handleViewChange("user")}
                className={`px-6 py-2 rounded-full font-medium transition-all ${
                  view === "user"
                    ? "bg-blue-600 text-white shadow-lg"
                    : "bg-gray-200 text-gray-700 hover:bg-blue-100"
                }`}
              >
                My Tickets
              </button>
              <button
                onClick={() => handleViewChange("staff")}
                className={`px-6 py-2 rounded-full font-medium transition-all ${
                  view === "staff"
                    ? "bg-blue-600 text-white shadow-lg"
                    : "bg-gray-200 text-gray-700 hover:bg-blue-100"
                }`}
              >
                Staff View
              </button>
            </div>

            {view === "user" ? (
              // User View
              <div className="flex flex-col gap-6">
                <form
                  onSubmit={handleNewTicketSubmit}
                  className="bg-blue-50 p-6 rounded-xl shadow-inner"
                >
                  <h2 className="text-2xl font-bold mb-4 text-blue-700">
                    Submit a New Ticket
                  </h2>
                  <div className="flex flex-col gap-4">
                    <input
                      type="text"
                      placeholder="Ticket Title"
                      value={newTicketTitle}
                      onChange={(e) => setNewTicketTitle(e.target.value)}
                      className="p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <textarea
                      placeholder="Describe your issue..."
                      value={newTicketDescription}
                      onChange={(e) =>
                        setNewTicketDescription(e.target.value)
                      }
                      className="p-3 border border-gray-300 rounded-lg h-32 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <button
                      type="submit"
                      className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                    >
                      Submit Ticket
                    </button>
                  </div>
                </form>

                <h2 className="text-2xl font-bold mt-4">My Submitted Tickets</h2>
                {loading ? (
                  <p className="text-gray-500">Loading tickets...</p>
                ) : tickets.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="bg-gray-100 p-6 rounded-xl shadow-sm border border-gray-200"
                      >
                        <div className="flex justify-between items-center mb-2">
                          <h3 className="text-xl font-bold text-gray-900">
                            {ticket.title}
                          </h3>
                          {renderTicketStatus(ticket.status)}
                        </div>
                        <p className="text-gray-600 mb-2">{ticket.description}</p>
                        <p className="text-sm text-gray-400">
                          Submitted:{" "}
                          {ticket.createdAt
                            ? new Date(
                                ticket.createdAt.toDate()
                              ).toLocaleString()
                            : "N/A"}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">
                    You haven't submitted any tickets yet.
                  </p>
                )}
              </div>
            ) : (
              // Staff View
              <div className="flex flex-col gap-6">
                <h2 className="text-2xl font-bold">All Support Tickets</h2>
                {loading ? (
                  <p className="text-gray-500">Loading tickets...</p>
                ) : tickets.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="bg-gray-100 p-6 rounded-xl shadow-sm border border-gray-200"
                      >
                        <div className="flex justify-between items-center mb-2">
                          <h3 className="text-xl font-bold text-gray-900">
                            {ticket.title}
                          </h3>
                          <div className="flex items-center gap-2">
                            {renderTicketStatus(ticket.status)}
                            {ticket.status === "Open" ? (
                              <button
                                onClick={() =>
                                  updateTicketStatus(ticket.id, "Closed")
                                }
                                className="text-sm px-3 py-1 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors"
                              >
                                Mark Closed
                              </button>
                            ) : (
                              <button
                                onClick={() =>
                                  updateTicketStatus(ticket.id, "Open")
                                }
                                className="text-sm px-3 py-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                              >
                                Re-open
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-gray-600 mb-2">{ticket.description}</p>
                        <p className="text-sm text-gray-400">
                          Submitted:{" "}
                          {ticket.createdAt
                            ? new Date(
                                ticket.createdAt.toDate()
                              ).toLocaleString()
                            : "N/A"}{" "}
                          by User:{" "}
                          <span className="font-mono">{ticket.submitterId}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">
                    No tickets have been submitted yet.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;

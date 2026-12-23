import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addMember,
  clearWorkspaceError,
  createWorkspace,
  getDocId,
  removeMember,
  updateWorkspace,
} from "./workspaceSlice.js";

function WorkspaceSettings({ activeWorkspace, activeId, user, saving, error }) {
  const dispatch = useDispatch();

  const currentUserId = String(user?.id || user?._id || "");
  const ownerId =
    typeof activeWorkspace.owner === "object"
      ? getDocId(activeWorkspace.owner)
      : String(activeWorkspace.owner || "");

  const myMember = activeWorkspace.members?.find((m) => {
    const memberId =
      typeof m.user === "object" ? getDocId(m.user) : String(m.user || "");
    return memberId === currentUserId;
  });
  const isAdmin = myMember?.role === "admin";

  // Automatically reset whenever key={activeId} changes
  const [renameValue, setRenameValue] = useState(activeWorkspace.name || "");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("member");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    return () => {
      dispatch(clearWorkspaceError());
    };
  }, [dispatch]);

  const handleRename = async (e) => {
    e.preventDefault();
    const name = renameValue.trim();
    if (!name || !activeId) return;
    setSuccessMessage("");
    try {
      await dispatch(updateWorkspace({ workspaceId: activeId, name })).unwrap();
      setRenameValue(name);
      setSuccessMessage("Workspace renamed.");
    } catch {
      // Error is stored in Redux state.workspaces.error
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    const email = memberEmail.trim();
    if (!email || !activeId) return;
    setSuccessMessage("");
    try {
      await dispatch(
        addMember({ workspaceId: activeId, email, role: memberRole }),
      ).unwrap();
      setMemberEmail("");
      setMemberRole("member");
      setSuccessMessage("Member added to workspace.");
    } catch {
      // Error is stored in Redux state.workspaces.error
    }
  };

  const handleRemove = async (userId) => {
    if (!activeId) return;
    setSuccessMessage("");
    try {
      await dispatch(removeMember({ workspaceId: activeId, userId })).unwrap();
      setSuccessMessage("Member removed.");
    } catch {
      // Error is stored in Redux state.workspaces.error
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Members &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Managing{" "}
          <span className="font-medium text-slate-700 dark:text-slate-200">
            {activeWorkspace.name}
          </span>{" "}
          ({activeWorkspace.members.length}{" "}
          {activeWorkspace.members.length === 1 ? "member" : "members"})
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {successMessage}
        </div>
      )}

      {!isAdmin && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          You have <span className="font-semibold">member</span> access. Only
          workspace admins can rename the workspace or manage members.
        </div>
      )}

      {/* Rename Workspace (Admin Only) */}
      {isAdmin && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Workspace name
          </h2>
          <form
            onSubmit={handleRename}
            className="mt-4 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              required
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Save name
            </button>
          </form>
        </section>
      )}

      {/* Add Member (Admin Only) */}
      {isAdmin && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Add a member
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Enter the email of an existing registered user account.
          </p>
          <form
            onSubmit={handleAddMember}
            className="mt-4 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              placeholder="teammate@example.com"
              required
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
            />
            <select
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Add member
            </button>
          </form>
        </section>
      )}

      {/* Members List */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Members
          </h2>
        </div>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {activeWorkspace.members.map((member) => {
            const memberUserId =
              typeof member.user === "object"
                ? getDocId(member.user)
                : String(member.user || "");
            const isOwner = memberUserId === ownerId;
            const isSelf = memberUserId === currentUserId;
            const displayLabel =
              typeof member.user === "object"
                ? member.user.name || member.user.email || memberUserId
                : isSelf
                  ? `${user?.name} (${user?.email})`
                  : `User ID: ${memberUserId}`;

            return (
              <li
                key={memberUserId}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {displayLabel}
                  </span>
                  {isSelf && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      You
                    </span>
                  )}
                  {isOwner && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      Owner
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      member.role === "admin"
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {member.role}
                  </span>

                  {isAdmin && !isOwner && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleRemove(memberUserId)}
                      className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-500/15"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const MembersPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items, activeWorkspaceId, loading, saving, error } = useSelector(
    (state) => state.workspaces,
  );

  const [firstWorkspaceName, setFirstWorkspaceName] = useState("");

  const activeWorkspace = items.find((w) => getDocId(w) === activeWorkspaceId);
  const activeId = getDocId(activeWorkspace);

  const handleCreateFirst = async (e) => {
    e.preventDefault();
    const name = firstWorkspaceName.trim();
    if (!name) return;
    try {
      await dispatch(createWorkspace({ name })).unwrap();
      setFirstWorkspaceName("");
    } catch {
      // Error is stored in Redux state.workspaces.error
    }
  };

  if (loading) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Loading workspace...
      </p>
    );
  }

  if (!activeWorkspace) {
    return (
      <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Create your first workspace
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Workspaces keep expenses, budgets, and team roles separated.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleCreateFirst} className="mt-5 flex gap-2">
          <input
            type="text"
            value={firstWorkspaceName}
            onChange={(e) => setFirstWorkspaceName(e.target.value)}
            placeholder="e.g. Acme Engineering"
            required
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
          />
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Create
          </button>
        </form>
      </div>
    );
  }

  return (
    <WorkspaceSettings
      key={activeId}
      activeWorkspace={activeWorkspace}
      activeId={activeId}
      user={user}
      saving={saving}
      error={error}
    />
  );
};

export default MembersPage;

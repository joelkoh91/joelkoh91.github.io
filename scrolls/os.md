---
title: "The Kernel Depths"
module: "Operating Systems"
published: true
---

**Quest in one line:** I went underneath Windows: calling the Win32 API directly from Python, taking binaries apart, and writing the same injection and hooking tools that attackers use, so I know what defenders are looking for.

## What the module covered

- Memory management, the PE file format, linking and loading, processes and WOW64
- The registry, services and scheduling; access control and tokens
- Synchronization, inter-process communication, and API hooking and injection

## What I built

- **Memory tools.** A program that reserves and commits virtual memory with `VirtualAlloc` under different page protections; a mini VMMap that walks a whole process address space with `VirtualQueryEx` and exports every region to CSV; and a scanner that flags pages that are both writable and executable, the kind security tools treat as suspicious.
- **PE and linking work.** A classifier that tells EXEs, DLLs and invalid files apart from the PE header. I also repaired a broken DLL loader by fixing a corrupted import name and a dependency load order, and told static from dynamic linking by comparing imports, size and code sections.
- **Process launchers.** `CreateProcess` variants, including one with a hidden window and one that searches the PATH itself. I also analysed how WOW64 redirects file and registry access for 32-bit programs.
- **Service and registry tools.** A service controller built on the Service Control Manager APIs, a tracker that lists every service with its display name and executable path, and a per-user run counter kept in the registry.
- **A token tool.** Runs a command with another process's credentials by duplicating its access token and calling `CreateProcessAsUser`.
- **Synchronization and IPC.** Multithreaded programs coordinated with events, a mutex and a semaphore; an IPC client that synchronized with a server across processes, including duplicated handles; a named-pipe client; and my own version of the shell pipe operator, using anonymous pipes, for chains of any length.
- **Injection and hooking.** A DLL injector (`VirtualAllocEx`, `WriteProcessMemory`, `CreateRemoteThread`, `LoadLibrary`), a Microsoft Detours DLL that hooks `WriteFile`, and a keyboard hook with `SetWindowsHookEx`, scoped to Notepad only.

## How I checked it

- Confirmed each memory step in VMMap, and memory allocated inside another process in Process Explorer.
- Found where Windows keeps its services in the registry by watching with Process Monitor.
- Inspected and edited binaries with pefile and CFF Explorer, including making an executable load an extra DLL at start-up.
- Exploited a stack buffer overflow to get past a password check without the password, to see first-hand why memory safety matters.

## From the lab

Short excerpts from my own code (trimmed for length).

<figure><pre tabindex="0" aria-label="Code excerpt"><code>while kernel32.VirtualQueryEx(handle, address, ctypes.byref(mbi),
                              ctypes.sizeof(mbi)):
    base, size = mbi.BaseAddress or 0, mbi.RegionSize
    # committed pages that are exactly read-write-execute,
    # ignoring the Guard / NoCache / WriteCombine modifiers
    if mbi.State == MEM_COMMIT and \
            (mbi.Protect &amp; ~MODIFIERS) == PAGE_EXECUTE_READWRITE:
        rwx_ranges.append((base, size, TYPE.get(mbi.Type, &quot;&quot;)))
    if base + size &lt;= address:
        break  # no forward progress: stop
    address = base + size</code></pre><figcaption>From <code>rwx.py</code>: walking another process's memory with <code>VirtualQueryEx</code> and keeping the regions that are writable and executable at once, a classic sign of injected code.</figcaption></figure>

<figure><pre tabindex="0" aria-label="Code excerpt"><code>BOOL WINAPI MyWriteFile(HANDLE hFile, LPCVOID lpBuffer,
    DWORD nBytes, LPDWORD lpWritten, LPOVERLAPPED lpOverlapped)
{
    std::string data(static_cast&lt;const char*&gt;(lpBuffer), nBytes);
    std::reverse(data.begin(), data.end());
    return RealWriteFile(hFile, data.c_str(), nBytes,
                         lpWritten, lpOverlapped);
}
// in DllMain, on DLL_PROCESS_ATTACH:
DetourAttach(&amp;(PVOID&amp;)RealWriteFile, MyWriteFile);</code></pre><figcaption>From my Detours DLL: every <code>WriteFile</code> call in the target process lands in <code>MyWriteFile</code>, which reverses the data before passing it on. The same trick lets malware hide or change what programs write.</figcaption></figure>

<figure><pre tabindex="0" aria-label="Code excerpt"><code>for i in range(n):
    stdin_h  = parent_stdin if i == 0 else inter[i - 1][0]
    stdout_h = out_write if i == n - 1 else inter[i][1]
    # only this child&#x27;s two pipe ends may be inherited
    win32api.SetHandleInformation(stdin_h, HANDLE_FLAG_INHERIT, 1)
    win32api.SetHandleInformation(stdout_h, HANDLE_FLAG_INHERIT, 1)
    procs.append(win32process.CreateProcess(
        None, commands[i], None, None, True, 0, None, None, si))
    win32api.SetHandleInformation(stdin_h, HANDLE_FLAG_INHERIT, 0)
    win32api.SetHandleInformation(stdout_h, HANDLE_FLAG_INHERIT, 0)</code></pre><figcaption>From <code>pipeline.py</code>: my own version of the shell's <code>|</code> operator for any number of commands. The careful part is handle inheritance: each child gets only its own two pipe ends, so every stage sees end-of-file when the one before it finishes.</figcaption></figure>

## Why it matters on defence

Most Windows malware hides in exactly these places: injected threads, hooked APIs, writable and executable memory, borrowed tokens and hijacked services. Having built each technique myself, I know what it looks like in Process Explorer, a memory map or an EDR alert, and which API calls give it away.

**Tools:** Python (ctypes, pywin32), Win32 API, Microsoft Detours, pefile, CFF Explorer, Sysinternals (Process Monitor, Process Explorer, VMMap), icacls.

/* "Try it in one command", word for word from the Tessera README
   (https://github.com/AthulRm18/Tessera#try-it). Keep the two in step.
   Shared by the homepage's RunCommand and the dashboard's Terminal page. */
export const CHECK =
  'cd ~ && git clone https://github.com/AthulRm18/Tessera.git tessera-check && cd tessera-check && docker run --rm -it -v /var/run/docker.sock:/var/run/docker.sock -v "$PWD:$PWD" -v /tmp:/tmp -w "$PWD" python:3.12-slim bash scripts/clean_container_check.sh';

export const SHELLS = [
  { id: "linux", label: "Linux / WSL2", prompt: "$", command: CHECK },
  { id: "windows", label: "PowerShell", prompt: ">", command: `wsl -e bash -lc '${CHECK}'` },
] as const;

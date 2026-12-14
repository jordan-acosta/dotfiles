#!/bin/bash
###
# Creates symlinks in ~ for dotfiles and in the Pi agent directory for the
# selected profile. See pi/README.md.
###

set -euo pipefail

dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# link dotfiles
backup=~/dotfiles-backup
files="config vimrc gitconfig bashrc profile tmux.conf yarnrc zshrc zprofile"

echo "Creating $backup for backup of any existing dotfiles in ~"
mkdir -p "$backup"
echo "...done"

echo "Backing up existing files and creating symlinks in $dir:"
for file in $files; do
	source="$dir/$file"
	target="$HOME/.$file"

	if [ -L "$target" ] && [ "$(readlink "$target")" = "$source" ]; then
		echo "Already linked $target"
		continue
	fi

	if [ -L "$target" ]; then
		echo "Removing old symlink $target"
		rm "$target"
	elif [ -e "$target" ]; then
		backup_target="$backup/.$file"
		if [ -e "$backup_target" ] || [ -L "$backup_target" ]; then
			backup_target="$backup_target.$(date +%Y%m%d%H%M%S)"
		fi
		echo "Moving $target to $backup_target"
		mv "$target" "$backup_target"
	fi

	echo "Creating symlink to new $file in ~."
	ln -sfn "$source" "$target"
done
echo "...done"

# link pi resources
# Only these entries are linked. The agent directory also holds sessions, auth
# and other machine-local state, which don't belong in this repo.
pi_profile="${PI_PROFILE:-personal}"
pi_profile_dir="$dir/pi/profiles/$pi_profile"
pi_shared_dir="$dir/pi/shared"
pi_backup="$backup/pi"

if [ ! -d "$pi_profile_dir" ]; then
	echo "Unknown pi profile: $pi_profile" >&2
	echo "Available profiles: $(ls "$dir/pi/profiles" | tr '\n' ' ')" >&2
	exit 1
fi

case "$pi_profile" in
	personal) pi_default_target="$HOME/.pi/agent" ;;
	*) pi_default_target="$HOME/.pi/$pi_profile" ;;
esac
pi_target="${PI_CODING_AGENT_DIR:-$pi_default_target}"

link_into_pi() {
	local source="$1"
	local target="$2"
	local relative="${target#"$HOME"/}"

	mkdir -p "$(dirname "$target")"
	if [ -e "$target" ] && [ ! -L "$target" ]; then
		echo "Moving $target to $pi_backup/$relative"
		mkdir -p "$(dirname "$pi_backup/$relative")"
		mv "$target" "$pi_backup/$relative"
	fi
	ln -sfn "$source" "$target"
	echo "Linked $target"
}

echo "Linking pi profile '$pi_profile' into $pi_target"
pi_links="AGENTS.md:$pi_shared_dir/AGENTS.md extensions/subagent:$pi_shared_dir/extensions/subagent agents/coder.md:$pi_shared_dir/agents/coder.md settings.json:$pi_profile_dir/settings.json mcp.json:$pi_profile_dir/mcp.json"

for entry in $pi_links; do
	link_into_pi "${entry#*:}" "$pi_target/${entry%%:*}"
done

# Link profile-specific agents and extensions after the shared ones, so a
# profile can override a shared resource with the same name.
for kind in agents extensions; do
	[ -d "$pi_profile_dir/$kind" ] || continue
	for resource in "$pi_profile_dir/$kind"/*; do
		[ -e "$resource" ] || continue
		link_into_pi "$resource" "$pi_target/$kind/$(basename "$resource")"
	done
done

# Install package manifests. pi install writes the declarations into the
# profile's settings.json, so keep the manifests as the source of truth for
# what each profile should have.
if [ "${PI_SKIP_PACKAGE_INSTALL:-0}" != "1" ]; then
	if command -v pi >/dev/null 2>&1; then
		for manifest in "$pi_shared_dir/packages.txt" "$pi_profile_dir/packages.txt"; do
			[ -f "$manifest" ] || continue
			while IFS= read -r source; do
				case "$source" in
					''|'#'*) continue ;;
				esac
				echo "Installing $source into $pi_target"
				PI_CODING_AGENT_DIR="$pi_target" pi install "$source"
			done < "$manifest"
		done
	else
		echo "pi not found; skipping package installation for $pi_profile"
	fi
fi

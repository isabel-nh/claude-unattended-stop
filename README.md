# claude-unattended-stop

Claude Code mod that stops an unattended session from waiting forever on a question. If an `AskUserQuestion` dialog gets no answer within the time limit, the mod closes the dialog. The model then receives `User failed to answer` as the tool result, and continues or stops on its own judgment.

| Time left | Behavior |
| --- | --- |
| Whole wait | The status line shows `Question auto-dismisses in M:SS`, updated every second. If several dialogs are open, it shows the one that closes first. |
| 0:00 | The dialog closes. The model reads `User failed to answer. The question dialog closed after M:SS with no answer.` |

The mod sends no notifications of its own. The desktop app sends its own notification when a question needs an answer.

## Configuration

| Option | Default | Meaning |
| --- | --- | --- |
| `timeoutSeconds` | `300` | Seconds a dialog waits for an answer. A value of 0 or less uses the default. |

Set the option in the plugin's config menu, or in settings under `pluginConfigs.unattended-stop`.

## Install

The plugin is published through the [isabel-nh marketplace](https://github.com/isabel-nh/marketplace).

At the prompt of a Claude Code terminal session:

```
/plugin marketplace add isabel-nh/marketplace
/plugin install unattended-stop@isabel-nh
```

From a shell:

```bash
claude plugin marketplace add isabel-nh/marketplace
```

```bash
claude plugin install unattended-stop@isabel-nh
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `isabel-nh/marketplace`, then Add plugin.

Pick a scope when prompted (user scope applies to every session).

## Development

```
claude plugin validate .
claude plugin test .
tsc -p .
```

# Windows control window: run or stop the editor without a console window.
# Opened by the "Start ... .bat" file next to server.js. Closing the window stops the server.
# Uses only what ships with Windows (PowerShell + Windows Forms); keep this file ASCII-only.
param([string]$AppName = 'Axifolio')

Add-Type -AssemblyName System.Windows.Forms, System.Drawing
try {
  Add-Type -Namespace AxiLauncher -Name Native -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();'
  [void][AxiLauncher.Native]::SetProcessDPIAware()
} catch {}
[System.Windows.Forms.Application]::EnableVisualStyles()

$Root   = Split-Path -Parent $PSScriptRoot
$Server = Join-Path $Root 'server.js'
$Port   = if ($env:PORT) { [int]$env:PORT } else { 3000 }
$Base   = "http://localhost:$Port"
$Node   = (Get-Command node -ErrorAction SilentlyContinue | Select-Object -First 1).Source

$script:proc     = $null   # the server we started
$script:orphans  = @()     # a server from this folder that was already running
$script:ready    = $false
$script:opened   = $false  # editor opened in the browser once already
$script:outTask  = $null
$script:errTask  = $null

# ---------- window ----------
$font = New-Object System.Drawing.Font('Segoe UI', 10)
$form = New-Object System.Windows.Forms.Form
$form.Text = $AppName
$form.Font = $font
$form.StartPosition = 'CenterScreen'
$form.ClientSize = New-Object System.Drawing.Size(560, 380)
$form.MinimumSize = New-Object System.Drawing.Size(460, 320)
$form.BackColor = [System.Drawing.Color]::White
if ($Node) { try { $form.Icon = [System.Drawing.Icon]::ExtractAssociatedIcon($Node) } catch {} }

$layout = New-Object System.Windows.Forms.TableLayoutPanel
$layout.Dock = 'Fill'
$layout.Padding = New-Object System.Windows.Forms.Padding(18, 14, 18, 12)
$layout.ColumnCount = 1
$layout.RowCount = 5
[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('AutoSize')))
[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('AutoSize')))
[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('AutoSize')))
[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('Percent', 100)))
[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('AutoSize')))
$form.Controls.Add($layout)

$title = New-Object System.Windows.Forms.Label
$title.Text = $AppName
$title.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 16)
$title.AutoSize = $true
$title.Margin = New-Object System.Windows.Forms.Padding(0, 0, 0, 4)
$layout.Controls.Add($title)

$statusRow = New-Object System.Windows.Forms.FlowLayoutPanel
$statusRow.AutoSize = $true
$statusRow.WrapContents = $false
$statusRow.Margin = New-Object System.Windows.Forms.Padding(0, 0, 0, 10)
$dot = New-Object System.Windows.Forms.Label
$dot.Text = [string][char]0x25CF
$dot.Font = New-Object System.Drawing.Font('Segoe UI', 12)
$dot.AutoSize = $true
$status = New-Object System.Windows.Forms.Label
$status.AutoSize = $true
$status.Margin = New-Object System.Windows.Forms.Padding(0, 5, 0, 0)
$link = New-Object System.Windows.Forms.LinkLabel
$link.Text = "$Base/admin/"
$link.AutoSize = $true
$link.Margin = New-Object System.Windows.Forms.Padding(0, 5, 0, 0)
$link.Visible = $false
$statusRow.Controls.AddRange(@($dot, $status, $link))
$layout.Controls.Add($statusRow)

function New-Button([string]$text, [bool]$primary) {
  $b = New-Object System.Windows.Forms.Button
  $b.Text = $text
  $b.AutoSize = $true
  $b.MinimumSize = New-Object System.Drawing.Size(120, 36)
  $b.FlatStyle = 'Flat'
  $b.Margin = New-Object System.Windows.Forms.Padding(0, 0, 8, 0)
  $b.Cursor = [System.Windows.Forms.Cursors]::Hand
  if ($primary) {
    $b.BackColor = [System.Drawing.Color]::FromArgb(17, 17, 17)
    $b.ForeColor = [System.Drawing.Color]::White
    $b.FlatAppearance.BorderSize = 0
  } else {
    $b.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(200, 200, 200)
  }
  return $b
}
$buttons = New-Object System.Windows.Forms.FlowLayoutPanel
$buttons.AutoSize = $true
$buttons.WrapContents = $false
$buttons.Margin = New-Object System.Windows.Forms.Padding(0, 0, 0, 12)
$btnToggle = New-Button 'Run' $true
$btnEditor = New-Button 'Open editor' $false
$btnSite   = New-Button 'View site' $false
$buttons.Controls.AddRange(@($btnToggle, $btnEditor, $btnSite))
$layout.Controls.Add($buttons)

$log = New-Object System.Windows.Forms.TextBox
$log.Multiline = $true
$log.ReadOnly = $true
$log.ScrollBars = 'Vertical'
$log.Dock = 'Fill'
$log.Font = New-Object System.Drawing.Font('Consolas', 9)
$log.BackColor = [System.Drawing.Color]::FromArgb(247, 247, 247)
$log.BorderStyle = 'FixedSingle'
$layout.Controls.Add($log)

$note = New-Object System.Windows.Forms.Label
$note.Text = "Closing this window stops $AppName. Save your work in the editor first."
$note.ForeColor = [System.Drawing.Color]::FromArgb(110, 110, 110)
$note.AutoSize = $true
$note.Margin = New-Object System.Windows.Forms.Padding(0, 8, 0, 0)
$layout.Controls.Add($note)

# ---------- server ----------
function Add-Log([string]$line) { $log.AppendText($line + "`r`n") }

function Test-Running {
  if ($script:proc -and -not $script:proc.HasExited) { return $true }
  $script:orphans = @($script:orphans | Where-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue })
  return [bool]$script:orphans.Count
}

function Start-Server {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $Node
  $psi.Arguments = '"' + $Server + '"' + $(if ($script:opened) { '' } else { ' --open' })
  $psi.WorkingDirectory = $Root
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
  $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
  $script:ready = $false
  $script:opened = $true
  $log.Clear()
  $script:proc = [System.Diagnostics.Process]::Start($psi)
  $script:outTask = $script:proc.StandardOutput.ReadLineAsync()
  $script:errTask = $script:proc.StandardError.ReadLineAsync()
}

function Stop-Server {
  if ($script:proc -and -not $script:proc.HasExited) {
    try { $script:proc.Kill(); [void]$script:proc.WaitForExit(3000) } catch {}
  }
  foreach ($id in $script:orphans) { try { Stop-Process -Id $id -Force -ErrorAction Stop } catch {} }
  $script:orphans = @()
  $script:ready = $false
}

function Read-Output {
  while ($script:outTask -and $script:outTask.IsCompleted) {
    $line = $script:outTask.Result
    if ($null -eq $line) { $script:outTask = $null; break }
    if ($line -match 'is running') { $script:ready = $true }
    Add-Log $line
    $script:outTask = $script:proc.StandardOutput.ReadLineAsync()
  }
  while ($script:errTask -and $script:errTask.IsCompleted) {
    $line = $script:errTask.Result
    if ($null -eq $line) { $script:errTask = $null; break }
    Add-Log $line
    $script:errTask = $script:proc.StandardError.ReadLineAsync()
  }
}

function Update-View {
  $green = [System.Drawing.Color]::FromArgb(22, 163, 74)
  $amber = [System.Drawing.Color]::FromArgb(217, 119, 6)
  $grey  = [System.Drawing.Color]::FromArgb(160, 160, 160)
  if (-not $Node) {
    $dot.ForeColor = $grey
    $status.Text = 'Node.js is not installed on this computer.'
    $btnToggle.Text = 'Get Node.js'
    $link.Visible = $false
  } elseif (Test-Running) {
    if ($script:ready) {
      $dot.ForeColor = $green; $status.Text = 'Running at'; $link.Visible = $true
    } else {
      $dot.ForeColor = $amber; $status.Text = 'Starting...'; $link.Visible = $false
    }
    $btnToggle.Text = 'Stop'
  } else {
    $script:ready = $false
    $dot.ForeColor = $grey; $status.Text = 'Stopped'; $link.Visible = $false
    $btnToggle.Text = 'Run'
  }
  $btnEditor.Enabled = $script:ready
  $btnSite.Enabled = $script:ready
}

# ---------- events ----------
$btnToggle.Add_Click({
  if (-not $Node) { Start-Process 'https://nodejs.org/en/download'; return }
  if (Test-Running) { Stop-Server; Add-Log "`r`n$AppName has stopped." } else { Start-Server }
  Update-View
})
$btnEditor.Add_Click({ Start-Process "$Base/admin/" })
$btnSite.Add_Click({ Start-Process "$Base/" })
$link.Add_LinkClicked({ Start-Process "$Base/admin/" })

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 300
$timer.Add_Tick({ Read-Output; Update-View })

$form.Add_Shown({
  if (-not $Node) {
    Add-Log "$AppName needs Node.js (free). Click ""Get Node.js"", install the LTS version,"
    Add-Log 'then close this window and double-click the Start file again.'
  } else {
    # A server from this folder may still be running (e.g. this window was force-closed): take it over.
    $script:orphans = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
      Where-Object { $_.CommandLine -and $_.CommandLine.Contains($Server) } | ForEach-Object { $_.ProcessId })
    if ($script:orphans.Count) {
      $script:ready = $true
      $script:opened = $true
      Add-Log "$AppName was already running. Click Stop to stop it."
    } else {
      Start-Server
    }
  }
  Update-View
  $timer.Start()
})
$form.Add_FormClosing({ $timer.Stop(); Stop-Server })

[void]$form.ShowDialog()

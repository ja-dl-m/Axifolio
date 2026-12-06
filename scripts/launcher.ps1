# Windows control window: run or stop the editor without a console window.
# Opened by the "Start ... .bat" file. Closing the window stops the server.
# Uses only what ships with Windows (PowerShell + WPF); keep this file ASCII-only.
param([string]$AppName = 'Axifolio', [string]$Subtitle = 'Portfolio editor')

Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
try {
  Add-Type -Namespace AxiLauncher -Name Native -MemberDefinition @'
[DllImport("dwmapi.dll")] public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
[DllImport("shell32.dll", CharSet = CharSet.Unicode)] public static extern int SetCurrentProcessExplicitAppUserModelID(string id);
'@
  # Own taskbar button + icon instead of being grouped with PowerShell.
  [void][AxiLauncher.Native]::SetCurrentProcessExplicitAppUserModelID('Axifolio.Launcher.' + ($AppName -replace '\W', ''))
} catch {}

$Root   = Split-Path -Parent $PSScriptRoot
$Server = Join-Path $Root 'server.js'
$Port   = if ($env:PORT) { [int]$env:PORT } else { 3000 }
$Host_  = "localhost:$Port"
$Base   = "http://$Host_"
# The editor gets a new private address every time this window opens, and only this window
# knows it: typing /admin in a browser shows "page not found". Bookmarks to the editor won't work.
$EditorPath = 'edit-' + [guid]::NewGuid().ToString('N').Substring(0, 16)
$EditorUrl  = "$Base/$EditorPath/"
$Node   = (Get-Command node -ErrorAction SilentlyContinue | Select-Object -First 1).Source
$Version = try { (Get-Content (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json).version } catch { '' }

# ---------- theme (follows Windows light / dark setting) ----------
$dark = try { (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' -ErrorAction Stop).AppsUseLightTheme -eq 0 } catch { $false }
$c = if ($dark) {
  @{ BG='#0E0E11'; CARD='#16161A'; TEXT='#ECECEF'; MUTED='#9D9DA7'; BORDER='#27272C'; BORDER2='#35353C'; HOVER='#1F1F24';
     ACCENT='#7C66E8'; ACCENTHOVER='#8D79F2'; ACCENTTEXT='#B9ABFF'; ACCENTSOFT='#241F3D';
     OK='#4ADE80'; OKSOFT='#12261A'; WARN='#FDB022'; WARNSOFT='#33250B'; BAD='#FF6B5E'; BADSOFT='#3A1714'; OFF='#6B6B75'; OFFSOFT='#222227' }
} else {
  @{ BG='#F7F7F8'; CARD='#FFFFFF'; TEXT='#18181B'; MUTED='#63636B'; BORDER='#E4E4E7'; BORDER2='#D4D4D8'; HOVER='#F2F2F4';
     ACCENT='#6E56CF'; ACCENTHOVER='#5F47C0'; ACCENTTEXT='#5B43BD'; ACCENTSOFT='#F1EEFD';
     OK='#16834A'; OKSOFT='#E9F7EF'; WARN='#B54708'; WARNSOFT='#FFF6E5'; BAD='#D92D20'; BADSOFT='#FEF1F0'; OFF='#A1A1AA'; OFFSOFT='#F2F2F4' }
}

$xamlText = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Width="460" SizeToContent="Height" ResizeMode="CanMinimize" WindowStartupLocation="CenterScreen"
        Background="{DynamicResource BgB}" Foreground="{DynamicResource TextB}"
        FontFamily="Segoe UI Variable Text, Segoe UI" FontSize="13.5"
        UseLayoutRounding="True" SnapsToDevicePixels="True">
  <Window.Resources>
    <SolidColorBrush x:Key="BgB" Color="{{BG}}"/>
    <SolidColorBrush x:Key="CardB" Color="{{CARD}}"/>
    <SolidColorBrush x:Key="TextB" Color="{{TEXT}}"/>
    <SolidColorBrush x:Key="MutedB" Color="{{MUTED}}"/>
    <SolidColorBrush x:Key="BorderB" Color="{{BORDER}}"/>
    <SolidColorBrush x:Key="Border2B" Color="{{BORDER2}}"/>
    <SolidColorBrush x:Key="HoverB" Color="{{HOVER}}"/>
    <SolidColorBrush x:Key="AccentB" Color="{{ACCENT}}"/>
    <SolidColorBrush x:Key="AccentHoverB" Color="{{ACCENTHOVER}}"/>
    <SolidColorBrush x:Key="AccentTextB" Color="{{ACCENTTEXT}}"/>
    <SolidColorBrush x:Key="OkB" Color="{{OK}}"/>

    <DrawingImage x:Key="Logo">
      <DrawingImage.Drawing>
        <DrawingGroup>
          <GeometryDrawing>
            <GeometryDrawing.Geometry><RectangleGeometry Rect="0,0,64,64" RadiusX="16" RadiusY="16"/></GeometryDrawing.Geometry>
            <GeometryDrawing.Brush>
              <LinearGradientBrush StartPoint="0,0" EndPoint="1,1">
                <GradientStop Offset="0" Color="#25213A"/><GradientStop Offset="1" Color="#0D0C14"/>
              </LinearGradientBrush>
            </GeometryDrawing.Brush>
          </GeometryDrawing>
          <GeometryDrawing>
            <GeometryDrawing.Geometry><RectangleGeometry Rect="0,0,64,64" RadiusX="16" RadiusY="16"/></GeometryDrawing.Geometry>
            <GeometryDrawing.Brush>
              <RadialGradientBrush Center="0.5,0" GradientOrigin="0.5,0" RadiusX="0.9" RadiusY="0.9">
                <GradientStop Offset="0" Color="#738B7BFF"/><GradientStop Offset="1" Color="#008B7BFF"/>
              </RadialGradientBrush>
            </GeometryDrawing.Brush>
          </GeometryDrawing>
          <GeometryDrawing>
            <GeometryDrawing.Geometry><RectangleGeometry Rect="0.75,0.75,62.5,62.5" RadiusX="15.25" RadiusY="15.25"/></GeometryDrawing.Geometry>
            <GeometryDrawing.Pen><Pen Brush="#1AFFFFFF" Thickness="1.5"/></GeometryDrawing.Pen>
          </GeometryDrawing>
          <GeometryDrawing Geometry="M19,46 L32,17 L45,46">
            <GeometryDrawing.Pen><Pen Brush="White" Thickness="5.5" StartLineCap="Round" EndLineCap="Round" LineJoin="Round"/></GeometryDrawing.Pen>
          </GeometryDrawing>
          <GeometryDrawing Geometry="M25.5,36.5 L42.5,36.5">
            <GeometryDrawing.Pen>
              <Pen Thickness="5.5" StartLineCap="Round" EndLineCap="Round">
                <Pen.Brush>
                  <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                    <GradientStop Offset="0" Color="#A594FF"/><GradientStop Offset="1" Color="#6FB6FF"/>
                  </LinearGradientBrush>
                </Pen.Brush>
              </Pen>
            </GeometryDrawing.Pen>
          </GeometryDrawing>
        </DrawingGroup>
      </DrawingImage.Drawing>
    </DrawingImage>

    <Style x:Key="Btn" TargetType="Button">
      <Setter Property="Background" Value="{StaticResource CardB}"/>
      <Setter Property="Foreground" Value="{StaticResource TextB}"/>
      <Setter Property="BorderBrush" Value="{StaticResource Border2B}"/>
      <Setter Property="Tag" Value="{StaticResource HoverB}"/>
      <Setter Property="BorderThickness" Value="1"/>
      <Setter Property="Padding" Value="18,0"/>
      <Setter Property="Height" Value="40"/>
      <Setter Property="FontSize" Value="13.5"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="FocusVisualStyle" Value="{x:Null}"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border x:Name="b" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}"
                    BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="10" Padding="{TemplateBinding Padding}">
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True">
                <Setter TargetName="b" Property="Background" Value="{Binding Tag, RelativeSource={RelativeSource TemplatedParent}}"/>
              </Trigger>
              <Trigger Property="IsPressed" Value="True"><Setter TargetName="b" Property="Opacity" Value="0.85"/></Trigger>
              <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="b" Property="BorderBrush" Value="{StaticResource AccentB}"/></Trigger>
              <Trigger Property="IsEnabled" Value="False"><Setter TargetName="b" Property="Opacity" Value="0.4"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style x:Key="Primary" TargetType="Button" BasedOn="{StaticResource Btn}">
      <Setter Property="Background" Value="{StaticResource AccentB}"/>
      <Setter Property="BorderBrush" Value="{StaticResource AccentB}"/>
      <Setter Property="Foreground" Value="White"/>
      <Setter Property="Tag" Value="{StaticResource AccentHoverB}"/>
    </Style>
    <Style x:Key="Link" TargetType="Button">
      <Setter Property="Foreground" Value="{StaticResource AccentTextB}"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="FocusVisualStyle" Value="{x:Null}"/>
      <Setter Property="HorizontalAlignment" Value="Left"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border x:Name="b" Background="Transparent"><ContentPresenter/></Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="b" Property="Opacity" Value="0.75"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style x:Key="Switch" TargetType="ToggleButton">
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="FocusVisualStyle" Value="{x:Null}"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="ToggleButton">
            <Grid Width="48" Height="28" Background="Transparent">
              <Border x:Name="track" CornerRadius="14" Background="{StaticResource Border2B}"/>
              <Ellipse x:Name="knob" Width="22" Height="22" Fill="White" HorizontalAlignment="Left" Margin="3,0,0,0">
                <Ellipse.Effect><DropShadowEffect BlurRadius="5" ShadowDepth="1" Direction="270" Opacity="0.3"/></Ellipse.Effect>
              </Ellipse>
            </Grid>
            <ControlTemplate.Triggers>
              <Trigger Property="IsChecked" Value="True">
                <Setter TargetName="track" Property="Background" Value="{StaticResource OkB}"/>
                <Trigger.EnterActions>
                  <BeginStoryboard><Storyboard>
                    <ThicknessAnimation Storyboard.TargetName="knob" Storyboard.TargetProperty="Margin" To="23,0,0,0" Duration="0:0:0.16"/>
                  </Storyboard></BeginStoryboard>
                </Trigger.EnterActions>
                <Trigger.ExitActions>
                  <BeginStoryboard><Storyboard>
                    <ThicknessAnimation Storyboard.TargetName="knob" Storyboard.TargetProperty="Margin" To="3,0,0,0" Duration="0:0:0.16"/>
                  </Storyboard></BeginStoryboard>
                </Trigger.ExitActions>
              </Trigger>
              <Trigger Property="IsEnabled" Value="False"><Setter Property="Opacity" Value="0.5"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style x:Key="Label" TargetType="TextBlock">
      <Setter Property="Foreground" Value="{StaticResource MutedB}"/>
      <Setter Property="Margin" Value="0,0,0,10"/>
    </Style>
    <Style x:Key="Value" TargetType="TextBlock">
      <Setter Property="Margin" Value="0,0,0,10"/>
      <Setter Property="TextTrimming" Value="CharacterEllipsis"/>
    </Style>
  </Window.Resources>

  <StackPanel Margin="24,22,24,18">
    <!-- header -->
    <Grid Margin="0,0,0,20">
      <Grid.ColumnDefinitions><ColumnDefinition Width="Auto"/><ColumnDefinition/></Grid.ColumnDefinitions>
      <Image Source="{StaticResource Logo}" Width="46" Height="46" Margin="0,0,14,0" VerticalAlignment="Center"/>
      <StackPanel Grid.Column="1" VerticalAlignment="Center">
        <TextBlock x:Name="AppTitle" FontFamily="Segoe UI Variable Display, Segoe UI" FontSize="21" FontWeight="SemiBold"/>
        <TextBlock x:Name="AppSub" Foreground="{StaticResource MutedB}" FontSize="12.5" Margin="0,1,0,0"/>
      </StackPanel>
    </Grid>

    <!-- status card -->
    <Border Background="{StaticResource CardB}" BorderBrush="{StaticResource BorderB}" BorderThickness="1" CornerRadius="14" Padding="18,16">
      <Border.Effect><DropShadowEffect BlurRadius="18" ShadowDepth="2" Direction="270" Opacity="{{SHADOW}}"/></Border.Effect>
      <StackPanel>
        <Grid>
          <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions>
          <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
            <Grid Width="22" Height="22" Margin="0,0,10,0" VerticalAlignment="Center">
              <Ellipse x:Name="Halo" Width="22" Height="22"/>
              <Ellipse x:Name="Dot" Width="10" Height="10"/>
            </Grid>
            <StackPanel VerticalAlignment="Center">
              <TextBlock x:Name="StatusTitle" FontFamily="Segoe UI Variable Display, Segoe UI" FontSize="16" FontWeight="SemiBold"/>
              <TextBlock x:Name="StatusSub" Foreground="{StaticResource MutedB}" FontSize="12.5" TextWrapping="Wrap" Margin="0,1,0,0"/>
            </StackPanel>
          </StackPanel>
          <ToggleButton x:Name="Power" Grid.Column="1" Style="{StaticResource Switch}" VerticalAlignment="Center" ToolTip="Turn the editor on or off"/>
        </Grid>

        <Border Height="1" Background="{StaticResource BorderB}" Margin="0,16,0,14"/>

        <Grid x:Name="Info">
          <Grid.ColumnDefinitions><ColumnDefinition Width="92"/><ColumnDefinition/></Grid.ColumnDefinitions>
          <Grid.RowDefinitions><RowDefinition/><RowDefinition/><RowDefinition/><RowDefinition/></Grid.RowDefinitions>
          <TextBlock Style="{StaticResource Label}" Text="Editor"/>
          <Button x:Name="EditorLink" Grid.Column="1" Style="{StaticResource Link}" Margin="0,0,0,10"><TextBlock x:Name="EditorText"/></Button>
          <TextBlock Grid.Row="1" Style="{StaticResource Label}" Text="Website"/>
          <Button x:Name="SiteLink" Grid.Row="1" Grid.Column="1" Style="{StaticResource Link}" Margin="0,0,0,10"><TextBlock x:Name="SiteText"/></Button>
          <TextBlock Grid.Row="2" Style="{StaticResource Label}" Text="Your content"/>
          <Button x:Name="DataLink" Grid.Row="2" Grid.Column="1" Style="{StaticResource Link}" Margin="0,0,0,10" ToolTip="Open this folder">
            <TextBlock x:Name="DataText" TextTrimming="CharacterEllipsis"/>
          </Button>
          <TextBlock x:Name="PassLabel" Grid.Row="3" Style="{StaticResource Label}" Text="Password" Margin="0"/>
          <TextBlock x:Name="PassText" Grid.Row="3" Grid.Column="1" TextWrapping="Wrap">
            <Run x:Name="PassValue" FontFamily="Cascadia Mono, Consolas" FontWeight="SemiBold"/>
            <Run x:Name="PassHint" Foreground="{StaticResource MutedB}"/>
          </TextBlock>
        </Grid>
      </StackPanel>
    </Border>

    <!-- actions -->
    <Grid Margin="0,16,0,0">
      <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="10"/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions>
      <Button x:Name="PrimaryBtn" Style="{StaticResource Primary}"/>
      <Button x:Name="SiteBtn" Grid.Column="2" Style="{StaticResource Btn}" Content="View site"/>
    </Grid>

    <!-- details -->
    <Grid Margin="0,16,0,0">
      <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions>
      <TextBlock x:Name="Footer" Foreground="{StaticResource MutedB}" FontSize="12" VerticalAlignment="Center" TextWrapping="Wrap"/>
      <Button x:Name="DetailsBtn" Grid.Column="1" Style="{StaticResource Link}" FontSize="12" Margin="12,0,0,0" VerticalAlignment="Center"/>
    </Grid>
    <Border x:Name="LogBox" Visibility="Collapsed" Margin="0,10,0,0" Background="{StaticResource CardB}"
            BorderBrush="{StaticResource BorderB}" BorderThickness="1" CornerRadius="10" Padding="2">
      <TextBox x:Name="Log" Height="140" IsReadOnly="True" TextWrapping="Wrap" VerticalScrollBarVisibility="Hidden"
               BorderThickness="0" Background="Transparent" Foreground="{StaticResource MutedB}" Padding="8,6"
               FontFamily="Cascadia Mono, Consolas" FontSize="11.5"/>
    </Border>
  </StackPanel>
</Window>
'@
foreach ($k in $c.Keys) { $xamlText = $xamlText.Replace('{{' + $k + '}}', $c[$k]) }
$xamlText = $xamlText.Replace('{{SHADOW}}', $(if ($dark) { '0.35' } else { '0.07' }))
$win = [Windows.Markup.XamlReader]::Parse($xamlText)
function E($name) { $win.FindName($name) }
$ui = @{}
'AppTitle','AppSub','Halo','Dot','StatusTitle','StatusSub','Power','Info','EditorLink','EditorText','SiteLink','SiteText',
'DataLink','DataText','PassLabel','PassText','PassValue','PassHint','PrimaryBtn','SiteBtn','Footer','DetailsBtn','LogBox','Log' |
  ForEach-Object { $ui[$_] = E $_ }

function Brush([string]$hex) { $b = [Windows.Media.BrushConverter]::new().ConvertFromString($hex); $b.Freeze(); $b }

$win.Title = $AppName
$ui.AppTitle.Text = $AppName
$ui.AppSub.Text = $Subtitle + $(if ($Version) { "  " + [char]0x00B7 + "  v$Version" } else { '' })
$ui.EditorText.Text = "Private link, opens from this window"
$ui.SiteText.Text = $Host_
$ui.Footer.Text = "Closing this window turns $AppName off."
$ui.DetailsBtn.Content = 'Show details'

# Window / taskbar icon from the logo.
try {
  $dv = New-Object Windows.Media.DrawingVisual
  $dc = $dv.RenderOpen(); $dc.DrawImage($win.Resources['Logo'], (New-Object Windows.Rect(0, 0, 64, 64))); $dc.Close()
  $bmp = New-Object Windows.Media.Imaging.RenderTargetBitmap(64, 64, 96, 96, [Windows.Media.PixelFormats]::Pbgra32)
  $bmp.Render($dv); $win.Icon = $bmp
} catch {}

# ---------- server ----------
$script:proc = $null; $script:orphans = @(); $script:ready = $false; $script:opened = $false
$script:outTask = $null; $script:errTask = $null; $script:problem = $null
$script:dataDir = if ($env:DATA_DIR) { $env:DATA_DIR } else { Join-Path $Root 'data' }
$script:defaultPass = $false

function Add-Log([string]$line) {
  # The server's own console hint is about a console window this app doesn't have.
  if ($line -match 'Keep this window open') { return }
  $line = $line.Replace($EditorPath, '(private link)')
  if (-not $line.Trim() -and -not $ui.Log.Text.Trim()) { return }
  $ui.Log.AppendText($line + "`r`n"); $ui.Log.ScrollToEnd()
  if ($line -match 'is running') { $script:ready = $true; $script:problem = $null }
  if ($line -match '^\s*Data dir:\s*(.+)$') { $script:dataDir = $Matches[1].Trim() }
  if ($line -match '^\s*Password:\s*admin123') { $script:defaultPass = $true }
  if ($line -match 'already in use') { $script:problem = "Port $Port is busy: $AppName is probably open in another window. Use that window's Open editor button, or close it and turn this on again." }
  if ($line -match 'needs Node\.js 18') { $script:problem = 'This computer has an old Node.js. Install the latest LTS version.' }
}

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
  $psi.EnvironmentVariables['HOST'] = '127.0.0.1'   # only this computer can connect
  $psi.EnvironmentVariables['ADMIN_PATH'] = $EditorPath   # editor only reachable from this window
  $script:ready = $false; $script:opened = $true; $script:problem = $null
  $ui.Log.Clear()
  $script:proc = [System.Diagnostics.Process]::Start($psi)
  $script:outTask = $script:proc.StandardOutput.ReadLineAsync()
  $script:errTask = $script:proc.StandardError.ReadLineAsync()
}

function Stop-Server {
  if ($script:proc -and -not $script:proc.HasExited) {
    try { $script:proc.Kill(); [void]$script:proc.WaitForExit(3000) } catch {}
  }
  foreach ($id in $script:orphans) { try { Stop-Process -Id $id -Force -ErrorAction Stop } catch {} }
  $script:orphans = @(); $script:ready = $false
}

function Read-Output {
  while ($script:outTask -and $script:outTask.IsCompleted) {
    $line = $script:outTask.Result
    if ($null -eq $line) { $script:outTask = $null; break }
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

function Short-Path([string]$p) {
  $parts = $p.TrimEnd('\') -split '\\'
  if ($parts.Count -le 3) { return $p }
  return '...\' + ($parts[-2..-1] -join '\')
}

$script:lastState = ''
function Update-View {
  if (-not $Node) { $state = 'nonode' }
  elseif (Test-Running) { $state = if ($script:ready) { 'on' } else { 'starting' } }
  elseif ($script:problem) { $state = 'problem' }
  else { $state = 'off' }
  if (-not (Test-Running)) { $script:ready = $false }

  $ui.DataText.Text = Short-Path $script:dataDir
  $ui.DataLink.ToolTip = "Open " + $script:dataDir
  $showPass = $script:defaultPass
  $ui.PassLabel.Visibility = if ($showPass) { 'Visible' } else { 'Collapsed' }
  $ui.PassText.Visibility  = if ($showPass) { 'Visible' } else { 'Collapsed' }
  if ($showPass) {
    $ui.PassValue.Text = 'admin123'
    $ui.PassHint.Text = '  default, change it in Settings'
  }

  if ($state -eq $script:lastState) { return }
  $script:lastState = $state
  switch ($state) {
    'on'       { $fg = $c.OK;   $bg = $c.OKSOFT;   $t = 'Running';   $s = 'Click Open editor to edit. Only this computer can reach it.' }
    'starting' { $fg = $c.WARN; $bg = $c.WARNSOFT; $t = 'Starting';  $s = 'One moment...' }
    'problem'  { $fg = $c.BAD;  $bg = $c.BADSOFT;  $t = "Couldn't start"; $s = $script:problem }
    'nonode'   { $fg = $c.BAD;  $bg = $c.BADSOFT;  $t = 'Node.js needed'; $s = 'Install the free LTS version, then open this window again.' }
    default    { $fg = $c.OFF;  $bg = $c.OFFSOFT;  $t = 'Off';       $s = 'Turn it on to edit your portfolio.' }
  }
  $ui.Dot.Fill = Brush $fg
  $ui.Halo.Fill = Brush $bg
  $ui.StatusTitle.Text = $t
  $ui.StatusSub.Text = $s
  $ui.Power.IsChecked = ($state -eq 'on' -or $state -eq 'starting')
  $ui.Power.Visibility = if ($state -eq 'nonode') { 'Collapsed' } else { 'Visible' }
  $live = ($state -eq 'on')
  $ui.Info.Opacity = if ($live) { 1 } else { 0.45 }
  $ui.EditorLink.IsEnabled = $live
  $ui.SiteLink.IsEnabled = $live
  $ui.SiteBtn.IsEnabled = $live
  switch ($state) {
    'nonode'  { $ui.PrimaryBtn.Content = 'Get Node.js';   $ui.PrimaryBtn.IsEnabled = $true }
    'on'      { $ui.PrimaryBtn.Content = 'Open editor';   $ui.PrimaryBtn.IsEnabled = $true }
    'starting'{ $ui.PrimaryBtn.Content = 'Open editor';   $ui.PrimaryBtn.IsEnabled = $false }
    default   { $ui.PrimaryBtn.Content = "Turn on and open"; $ui.PrimaryBtn.IsEnabled = $true }
  }
}

# ---------- events ----------
$script:pendingOpen = $false
$ui.Power.Add_Click({
  if (Test-Running) { Stop-Server; Add-Log ''; Add-Log "$AppName was turned off." } else { Start-Server }
  $script:lastState = ''; Update-View
})
$ui.PrimaryBtn.Add_Click({
  if (-not $Node) { Start-Process 'https://nodejs.org/en/download'; return }
  if (Test-Running) { Start-Process $EditorUrl }
  else { $first = -not $script:opened; Start-Server; if (-not $first) { $script:pendingOpen = $true }; $script:lastState = ''; Update-View }
})
$ui.SiteBtn.Add_Click({ Start-Process "$Base/" })
$ui.EditorLink.Add_Click({ Start-Process $EditorUrl })
$ui.SiteLink.Add_Click({ Start-Process "$Base/" })
$ui.DataLink.Add_Click({ if (Test-Path $script:dataDir) { Start-Process explorer.exe -ArgumentList ('"' + $script:dataDir + '"') } })
$ui.DetailsBtn.Add_Click({
  if ($ui.LogBox.Visibility -eq 'Visible') { $ui.LogBox.Visibility = 'Collapsed'; $ui.DetailsBtn.Content = 'Show details' }
  else { $ui.LogBox.Visibility = 'Visible'; $ui.DetailsBtn.Content = 'Hide details'; $ui.Log.UpdateLayout(); $ui.Log.ScrollToEnd() }
})

$timer = New-Object Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromMilliseconds(250)
$timer.Add_Tick({
  Read-Output
  if ($script:pendingOpen -and $script:ready) { $script:pendingOpen = $false; Start-Process $EditorUrl }
  Update-View
})

$win.Add_SourceInitialized({
  try {
    $hwnd = (New-Object Windows.Interop.WindowInteropHelper($win)).Handle
    $on = [int]$dark; [void][AxiLauncher.Native]::DwmSetWindowAttribute($hwnd, 20, [ref]$on, 4)   # dark title bar
    $round = 2;       [void][AxiLauncher.Native]::DwmSetWindowAttribute($hwnd, 33, [ref]$round, 4) # rounded corners
  } catch {}
})
$win.Add_ContentRendered({
  if ($Node) {
    # A server from this folder may still be running (e.g. this window was force-closed): take it over.
    $script:orphans = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
      Where-Object { $_.CommandLine -and $_.CommandLine.Contains($Server) } | ForEach-Object { $_.ProcessId })
    if ($script:orphans.Count) { Stop-Server; Add-Log "$AppName was still running from before. Restarting it..."; Start-Sleep -Milliseconds 500 }
    Start-Server
  }
  Update-View
  $timer.Start()
})
$win.Add_Closing({ $timer.Stop(); Stop-Server })

Update-View
[void]$win.ShowDialog()

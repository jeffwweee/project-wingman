#!/bin/bash

# Wingman Startup Script
# Starts the gateway and main orchestrator CLI

set -e

# Configuration
WORKSPACE="${WORKSPACE:-$HOME/wingman-workspace}"
GATEWAY_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LOGS_DIR="$WORKSPACE/logs"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║       Wingman Gateway Startup         ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Ensure logs directory exists
mkdir -p "$LOGS_DIR"

# Function to kill existing sessions
kill_sessions() {
    echo -e "${YELLOW}Stopping existing sessions...${NC}"
    tmux kill-session -t claude 2>/dev/null || true
    tmux kill-session -t cron 2>/dev/null || true
    tmux kill-session -t gateway 2>/dev/null || true

    # Kill any node processes running gateway
    pkill -f "node.*gateway" 2>/dev/null || true

    sleep 1
}

# Function to start main orchestrator
start_orchestrator() {
    echo -e "${BLUE}Starting main orchestrator (tmux: claude)...${NC}"

    if ! command -v claude &> /dev/null; then
        echo -e "${RED}Error: 'claude' CLI not found in PATH${NC}"
        echo -e "${YELLOW}Please install Claude Code CLI or update your PATH${NC}"
        exit 1
    fi

    tmux new-session -d -s claude -c "$WORKSPACE"
    tmux send-keys -t claude "claude" Enter

    echo -e "${GREEN}✓ Main orchestrator started${NC}"
}

# Function to start gateway
start_gateway() {
    echo -e "${BLUE}Starting gateway (Node.js)...${NC}"

    cd "$GATEWAY_DIR"

    # Check if node_modules exists
    if [ ! -d "node_modules" ]; then
        echo -e "${YELLOW}Installing dependencies...${NC}"
        npm install
    fi

    # Build if dist doesn't exist or source is newer
    if [ ! -d "dist" ] || [ "$(find src -newer dist -type f | wc -l)" -gt 0 ]; then
        echo -e "${YELLOW}Building gateway...${NC}"
        npm run build
    fi

    # Start gateway in background
    nohup node dist/gateway/index.js > "$LOGS_DIR/gateway.log" 2>&1 &
    echo $! > "$WORKSPACE/.wingman/sessions/gateway.pid"

    sleep 2

    # Check if gateway started successfully
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Gateway started${NC}"
    else
        echo -e "${RED}✗ Gateway failed to start${NC}"
        echo -e "${YELLOW}Check logs at: $LOGS_DIR/gateway.log${NC}"
        exit 1
    fi
}

# Function to print status
print_status() {
    echo ""
    echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║     Wingman Started Successfully      ║${NC}"
    echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "📂 Workspace:    ${WORKSPACE}"
    echo -e "🌐 Gateway:      http://localhost:3000"
    echo -e "📋 Health:       http://localhost:3000/health"
    echo ""
    echo -e "🔧 Tmux Sessions:"
    echo -e "   Main CLI:     tmux attach -t claude"
    echo ""
    echo -e "📝 Logs:"
    echo -e "   Gateway:      $LOGS_DIR/gateway.log"
    echo ""
}

# Function to stop Wingman
stop_wingman() {
    echo -e "${YELLOW}Stopping Wingman...${NC}"
    kill_sessions
    echo -e "${GREEN}✓ Wingman stopped${NC}"
}

# Function to show status
status_wingman() {
    echo -e "${BLUE}Wingman Status:${NC}"
    echo ""

    # Check tmux sessions
    echo -e "🔧 Tmux Sessions:"
    if tmux has-session -t claude 2>/dev/null; then
        echo -e "   claude (orchestrator):  ${GREEN}running${NC}"
    else
        echo -e "   claude (orchestrator):  ${RED}stopped${NC}"
    fi

    if tmux has-session -t cron 2>/dev/null; then
        echo -e "   cron (scheduled):       ${GREEN}running${NC}"
    else
        echo -e "   cron (scheduled):       ${YELLOW}idle${NC}"
    fi

    echo ""

    # Check gateway
    echo -e "🌐 Gateway:"
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo -e "   Status:    ${GREEN}running${NC}"
        echo -e "   Health:    http://localhost:3000/health"
        echo -e "   Channels:  http://localhost:3000/api/status"
    else
        echo -e "   Status:    ${RED}stopped${NC}"
    fi

    echo ""
}

# Main script logic
case "${1:-start}" in
    start)
        kill_sessions
        start_gateway
        start_orchestrator
        print_status
        ;;
    stop)
        stop_wingman
        ;;
    restart)
        stop_wingman
        sleep 1
        $0 start
        ;;
    status)
        status_wingman
        ;;
    logs)
        tail -f "$LOGS_DIR/gateway.log"
        ;;
    attach)
        tmux attach -t claude
        ;;
    *)
        echo "Usage: $0 {start|stop|restart|status|logs|attach}"
        echo ""
        echo "Commands:"
        echo "  start    Start Wingman (gateway + orchestrator)"
        echo "  stop     Stop all Wingman components"
        echo "  restart  Restart Wingman"
        echo "  status   Show Wingman status"
        echo "  logs     Tail gateway logs"
        echo "  attach   Attach to main orchestrator session"
        exit 1
        ;;
esac

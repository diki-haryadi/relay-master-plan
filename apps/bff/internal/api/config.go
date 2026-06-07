package api

import (
	"context"
	"net/http"
	"sync"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/data"
)

// configMu guards in-place edits to the process-local config copy.
var (
	configMu    sync.RWMutex
	configState = cloneConfig()
)

func cloneConfig() []data.ConfigEntry {
	out := make([]data.ConfigEntry, len(data.CONFIG))
	copy(out, data.CONFIG)
	return out
}

// ConfigOutput is the config list.
type ConfigOutput struct {
	Body []data.ConfigEntry
}

// ConfigEntryOutput is a single config entry.
type ConfigEntryOutput struct {
	Body data.ConfigEntry
}

// UpdateConfigInput carries ns/key path params plus the new value.
type UpdateConfigInput struct {
	NS  string `path:"ns" doc:"Config namespace"`
	Key string `path:"key" doc:"Config key"`
	Body struct {
		Val string `json:"val" doc:"New value"`
	}
}

func (h *Handlers) registerConfig(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "listConfig",
		Method:      http.MethodGet,
		Path:        "/api/config",
		Summary:     "List configuration entries",
		Tags:        []string{"Config"},
	}, func(ctx context.Context, _ *struct{}) (*ConfigOutput, error) {
		if _, _, err := h.guard(ctx, "config.read"); err != nil {
			return nil, err
		}
		configMu.RLock()
		defer configMu.RUnlock()
		out := make([]data.ConfigEntry, len(configState))
		copy(out, configState)
		return &ConfigOutput{Body: out}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "updateConfig",
		Method:      http.MethodPut,
		Path:        "/api/config/{ns}/{key}",
		Summary:     "Update a configuration value",
		Tags:        []string{"Config"},
	}, func(ctx context.Context, in *UpdateConfigInput) (*ConfigEntryOutput, error) {
		p, role, err := h.guard(ctx, "config.write")
		if err != nil {
			return nil, err
		}

		configMu.Lock()
		defer configMu.Unlock()
		idx := -1
		for i := range configState {
			if configState[i].NS == in.NS && configState[i].Key == in.Key {
				idx = i
				break
			}
		}
		if idx < 0 {
			return nil, huma.Error404NotFound("config entry not found")
		}
		entry := configState[idx]
		// PJP payment namespace and locked entries are read-only.
		if entry.Locked || in.NS == "payment" {
			h.audit(ctx, p, role, "config.update", in.NS+"/"+in.Key, "denied", "critical")
			return nil, huma.Error403Forbidden("PJP read-only: " + in.NS + "/" + in.Key + " cannot be modified")
		}
		entry.Val = in.Body.Val
		entry.By = p.Sub
		entry.At = time.Now().Format("2006-01-02")
		configState[idx] = entry

		h.audit(ctx, p, role, "config.update", in.NS+"/"+in.Key, "success", "write")
		return &ConfigEntryOutput{Body: entry}, nil
	})
}

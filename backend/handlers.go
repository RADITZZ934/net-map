package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
)

type PlanData struct {
	Rooms  []map[string]any `json:"rooms"`
	Walls  []map[string]any `json:"walls"`
	Doors  []map[string]any `json:"doors"`
	Labels []map[string]any `json:"labels"`
}

type FloorPlanRequest struct {
	Code         string   `json:"code"`
	Name         string   `json:"name"`
	Location     string   `json:"location_label"`
	GridSize     int      `json:"grid_size"`
	CanvasWidth  int      `json:"canvas_width"`
	CanvasHeight int      `json:"canvas_height"`
	PlanData     PlanData `json:"plan_data"`
}

type SaveMapPayload struct {
	FloorPlanID  *string         `json:"floor_plan_id"`
	Name         string          `json:"name"`
	Description  string          `json:"description"`
	DefaultView  string          `json:"default_view"`
	ImportedPlan json.RawMessage `json:"imported_plan"`
	Devices      []DeviceInput   `json:"devices"`
	Links        []LinkInput     `json:"links"`
}

type DeviceInput struct {
	ID         string  `json:"id"`
	DeviceType string  `json:"device_type"`
	Label      string  `json:"label"`
	RoomID     *string `json:"room_id"`
	RoomName   *string `json:"room_name"`
	PosX       float64 `json:"pos_x"`
	PosY       float64 `json:"pos_y"`
	IPAddress  *string `json:"ip_address"`
	SSIDOrVLAN *string `json:"ssid_or_vlan"`
	Notes      *string `json:"notes"`
}

type LinkInput struct {
	SourceNodeID string  `json:"source_node_id"`
	TargetNodeID string  `json:"target_node_id"`
	LinkType     string  `json:"link_type"`
	RoutingStyle string  `json:"routing_style"`
	PortInfo     *string `json:"port_info"`
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(data)
}

func nullableJSON(raw json.RawMessage) any {
	if len(raw) == 0 || string(raw) == "null" {
		return nil
	}
	return string(raw)
}

func (s *Server) getDashboardSummary(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var floorPlans, maps, devices, links int
	err := s.db.QueryRow(ctx, `
		SELECT
			(SELECT COUNT(*) FROM floor_plans),
			(SELECT COUNT(*) FROM network_maps),
			(SELECT COUNT(*) FROM network_devices),
			(SELECT COUNT(*) FROM network_links)
	`).Scan(&floorPlans, &maps, &devices, &links)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil ringkasan dashboard"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]int{
		"floor_plans": floorPlans,
		"maps":        maps,
		"devices":     devices,
		"links":       links,
	})
}

func (s *Server) listFloorPlans(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	rows, err := s.db.Query(ctx, `
		SELECT id, code, name, COALESCE(location_label, ''), grid_size, canvas_width, canvas_height, plan_data, created_at, updated_at
		FROM floor_plans
		ORDER BY updated_at DESC
	`)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat daftar denah"})
		return
	}
	defer rows.Close()

	items := make([]map[string]any, 0)
	for rows.Next() {
		var id, code, name, location string
		var gridSize, width, height int
		var planBytes []byte
		var createdAt, updatedAt time.Time
		if err := rows.Scan(&id, &code, &name, &location, &gridSize, &width, &height, &planBytes, &createdAt, &updatedAt); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal membaca baris denah"})
			return
		}
		items = append(items, map[string]any{
			"id":             id,
			"code":           code,
			"name":           name,
			"location_label": location,
			"grid_size":      gridSize,
			"canvas_width":   width,
			"canvas_height":  height,
			"plan_data":      json.RawMessage(planBytes),
			"created_at":     createdAt,
			"updated_at":     updatedAt,
		})
	}
	writeJSON(w, http.StatusOK, items)
}

func (s *Server) createFloorPlan(w http.ResponseWriter, r *http.Request) {
	var req FloorPlanRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format JSON denah tidak valid"})
		return
	}
	if req.Name == "" || req.Code == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "code dan name wajib diisi"})
		return
	}
	if req.GridSize <= 0 {
		req.GridSize = 24
	}
	if req.CanvasWidth <= 0 {
		req.CanvasWidth = 1600
	}
	if req.CanvasHeight <= 0 {
		req.CanvasHeight = 1000
	}

	rawPlan, err := json.Marshal(req.PlanData)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "gagal memproses plan_data"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var id string
	err = s.db.QueryRow(ctx, `
		INSERT INTO floor_plans (code, name, location_label, grid_size, canvas_width, canvas_height, plan_data)
		VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
		RETURNING id
	`, req.Code, req.Name, req.Location, req.GridSize, req.CanvasWidth, req.CanvasHeight, string(rawPlan)).Scan(&id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menyimpan denah"})
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"id":      id,
		"code":    req.Code,
		"name":    req.Name,
		"message": "Denah berhasil disimpan",
	})
}

func (s *Server) getFloorPlan(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var code, name, location string
	var gridSize, width, height int
	var planBytes []byte
	var createdAt, updatedAt time.Time

	err := s.db.QueryRow(ctx, `
		SELECT code, name, COALESCE(location_label, ''), grid_size, canvas_width, canvas_height, plan_data, created_at, updated_at
		FROM floor_plans
		WHERE id = $1
	`, id).Scan(&code, &name, &location, &gridSize, &width, &height, &planBytes, &createdAt, &updatedAt)

	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "denah tidak ditemukan"})
		return
	}
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil denah"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"id":             id,
		"code":           code,
		"name":           name,
		"location_label": location,
		"grid_size":      gridSize,
		"canvas_width":   width,
		"canvas_height":  height,
		"plan_data":      json.RawMessage(planBytes),
		"created_at":     createdAt,
		"updated_at":     updatedAt,
	})
}

func (s *Server) updateFloorPlan(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var req FloorPlanRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format JSON denah tidak valid"})
		return
	}
	rawPlan, err := json.Marshal(req.PlanData)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "gagal memproses plan_data"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	tag, err := s.db.Exec(ctx, `
		UPDATE floor_plans
		SET code = COALESCE(NULLIF($2, ''), code),
		    name = COALESCE(NULLIF($3, ''), name),
		    location_label = $4,
		    grid_size = CASE WHEN $5 > 0 THEN $5 ELSE grid_size END,
		    canvas_width = CASE WHEN $6 > 0 THEN $6 ELSE canvas_width END,
		    canvas_height = CASE WHEN $7 > 0 THEN $7 ELSE canvas_height END,
		    plan_data = $8::jsonb,
		    updated_at = NOW()
		WHERE id = $1
	`, id, req.Code, req.Name, req.Location, req.GridSize, req.CanvasWidth, req.CanvasHeight, string(rawPlan))
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memperbarui denah"})
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "denah tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Denah berhasil diperbarui"})
}

func (s *Server) deleteFloorPlan(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	tag, err := s.db.Exec(ctx, `DELETE FROM floor_plans WHERE id = $1`, id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghapus denah"})
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "denah tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Denah berhasil dihapus"})
}

func (s *Server) exportFloorPlanJSON(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var code, name string
	var gridSize, width, height int
	var planBytes []byte

	err := s.db.QueryRow(ctx, `
		SELECT code, name, grid_size, canvas_width, canvas_height, plan_data
		FROM floor_plans
		WHERE id = $1
	`, id).Scan(&code, &name, &gridSize, &width, &height, &planBytes)

	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "denah tidak ditemukan"})
		return
	}
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil data denah"})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Content-Disposition", "attachment; filename=\"floorplan-"+code+".json\"")
	_ = json.NewEncoder(w).Encode(map[string]any{
		"schema":        "bina-netplan.floorplan.v1",
		"code":          code,
		"name":          name,
		"grid_size":     gridSize,
		"canvas_width":  width,
		"canvas_height": height,
		"plan_data":     json.RawMessage(planBytes),
	})
}

func (s *Server) listMaps(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	rows, err := s.db.Query(ctx, `
		SELECT id, floor_plan_id, name, COALESCE(description, ''), default_view, created_at, updated_at
		FROM network_maps
		ORDER BY updated_at DESC
	`)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat daftar peta jaringan"})
		return
	}
	defer rows.Close()

	items := make([]map[string]any, 0)
	for rows.Next() {
		var id, name, desc, defaultView string
		var fpID *string
		var createdAt, updatedAt time.Time
		if err := rows.Scan(&id, &fpID, &name, &desc, &defaultView, &createdAt, &updatedAt); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal membaca daftar peta"})
			return
		}
		items = append(items, map[string]any{
			"id":            id,
			"floor_plan_id": fpID,
			"name":          name,
			"description":   desc,
			"default_view":  defaultView,
			"created_at":    createdAt,
			"updated_at":    updatedAt,
		})
	}
	writeJSON(w, http.StatusOK, items)
}

func (s *Server) createNetworkMap(w http.ResponseWriter, r *http.Request) {
	var req SaveMapPayload
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "payload JSON tidak valid"})
		return
	}
	if req.Name == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "nama peta jaringan wajib diisi"})
		return
	}
	if req.DefaultView != "topology_only" {
		req.DefaultView = "with_plan"
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	tx, err := s.db.Begin(ctx)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memulai transaksi"})
		return
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var mapID string
	err = tx.QueryRow(ctx, `
		INSERT INTO network_maps (floor_plan_id, name, description, default_view, imported_plan)
		VALUES ($1, $2, $3, $4, $5::jsonb)
		RETURNING id
	`, req.FloorPlanID, req.Name, req.Description, req.DefaultView, nullableJSON(req.ImportedPlan)).Scan(&mapID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menyimpan peta jaringan"})
		return
	}

	idMap := make(map[string]string, len(req.Devices))
	for _, dev := range req.Devices {
		var insertedID string
		err := tx.QueryRow(ctx, `
			INSERT INTO network_devices (
				map_id, device_type, label, room_id, room_name,
				pos_x, pos_y, ip_address, ssid_or_vlan, notes
			)
			VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, '')::inet, $9, $10)
			RETURNING id
		`, mapID, dev.DeviceType, dev.Label, dev.RoomID, dev.RoomName,
			dev.PosX, dev.PosY, dev.IPAddress, dev.SSIDOrVLAN, dev.Notes).Scan(&insertedID)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menyimpan perangkat jaringan"})
			return
		}
		if dev.ID != "" {
			idMap[dev.ID] = insertedID
		}
	}

	for _, link := range req.Links {
		srcID, okSrc := idMap[link.SourceNodeID]
		dstID, okDst := idMap[link.TargetNodeID]
		if !okSrc || !okDst {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "relasi garis koneksi mengacu ke perangkat yang tidak valid"})
			return
		}
		if link.LinkType == "" {
			link.LinkType = "lan"
		}
		if link.RoutingStyle == "" {
			link.RoutingStyle = "orthogonal"
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO network_links (map_id, source_node_id, target_node_id, link_type, routing_style, port_info)
			VALUES ($1, $2, $3, $4, $5, $6)
		`, mapID, srcID, dstID, link.LinkType, link.RoutingStyle, link.PortInfo)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menyimpan garis koneksi"})
			return
		}
	}

	if err := tx.Commit(ctx); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal commit transaksi"})
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"id":      mapID,
		"name":    req.Name,
		"message": "Peta jaringan berhasil disimpan",
	})
}

func (s *Server) getNetworkMap(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var name, desc, defaultView string
	var fpID *string
	var importedPlan []byte
	err := s.db.QueryRow(ctx, `
		SELECT floor_plan_id, name, COALESCE(description, ''), default_view, imported_plan
		FROM network_maps WHERE id = $1
	`, id).Scan(&fpID, &name, &desc, &defaultView, &importedPlan)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "peta jaringan tidak ditemukan"})
		return
	}
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengambil peta jaringan"})
		return
	}

	devRows, err := s.db.Query(ctx, `
		SELECT id, device_type, label, room_id, room_name, pos_x, pos_y, host(ip_address), ssid_or_vlan, notes
		FROM network_devices WHERE map_id = $1
	`, id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat perangkat"})
		return
	}
	defer devRows.Close()

	devices := make([]map[string]any, 0)
	for devRows.Next() {
		var devID, devType, label string
		var roomID, roomName, ip, vlan, notes *string
		var px, py float64
		if err := devRows.Scan(&devID, &devType, &label, &roomID, &roomName, &px, &py, &ip, &vlan, &notes); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal membaca perangkat"})
			return
		}
		devices = append(devices, map[string]any{
			"id":           devID,
			"device_type":  devType,
			"label":        label,
			"room_id":      roomID,
			"room_name":    roomName,
			"pos_x":        px,
			"pos_y":        py,
			"ip_address":   ip,
			"ssid_or_vlan": vlan,
			"notes":        notes,
		})
	}

	linkRows, err := s.db.Query(ctx, `
		SELECT id, source_node_id, target_node_id, link_type, routing_style, port_info
		FROM network_links WHERE map_id = $1
	`, id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat garis koneksi"})
		return
	}
	defer linkRows.Close()

	links := make([]map[string]any, 0)
	for linkRows.Next() {
		var linkID, srcID, tgtID, linkType, style string
		var portInfo *string
		if err := linkRows.Scan(&linkID, &srcID, &tgtID, &linkType, &style, &portInfo); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal membaca garis koneksi"})
			return
		}
		links = append(links, map[string]any{
			"id":             linkID,
			"source_node_id": srcID,
			"target_node_id": tgtID,
			"link_type":      linkType,
			"routing_style":  style,
			"port_info":      portInfo,
		})
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"id":            id,
		"floor_plan_id": fpID,
		"name":          name,
		"description":   desc,
		"default_view":  defaultView,
		"imported_plan": json.RawMessage(importedPlan),
		"devices":       devices,
		"links":         links,
	})
}

func (s *Server) updateNetworkMap(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var req SaveMapPayload
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "payload JSON tidak valid"})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	tag, err := s.db.Exec(ctx, `
		UPDATE network_maps
		SET name = COALESCE(NULLIF($2, ''), name),
		    description = $3,
		    default_view = COALESCE(NULLIF($4, ''), default_view),
		    updated_at = NOW()
		WHERE id = $1
	`, id, req.Name, req.Description, req.DefaultView)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memperbarui peta jaringan"})
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "peta jaringan tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Peta jaringan diperbarui"})
}

func (s *Server) deleteNetworkMap(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	tag, err := s.db.Exec(ctx, `DELETE FROM network_maps WHERE id = $1`, id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghapus peta jaringan"})
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "peta jaringan tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Peta jaringan dihapus"})
}

func (s *Server) addDevice(w http.ResponseWriter, r *http.Request) {
	mapID := chi.URLParam(r, "id")
	var dev DeviceInput
	if err := json.NewDecoder(r.Body).Decode(&dev); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "payload perangkat tidak valid"})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var id string
	err := s.db.QueryRow(ctx, `
		INSERT INTO network_devices (
			map_id, device_type, label, room_id, room_name,
			pos_x, pos_y, ip_address, ssid_or_vlan, notes
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, '')::inet, $9, $10)
		RETURNING id
	`, mapID, dev.DeviceType, dev.Label, dev.RoomID, dev.RoomName,
		dev.PosX, dev.PosY, dev.IPAddress, dev.SSIDOrVLAN, dev.Notes).Scan(&id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menambah perangkat"})
		return
	}
	writeJSON(w, http.StatusCreated, map[string]string{"id": id})
}

func (s *Server) updateDevice(w http.ResponseWriter, r *http.Request) {
	mapID := chi.URLParam(r, "id")
	deviceID := chi.URLParam(r, "deviceId")
	var dev DeviceInput
	if err := json.NewDecoder(r.Body).Decode(&dev); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "payload perangkat tidak valid"})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	tag, err := s.db.Exec(ctx, `
		UPDATE network_devices
		SET label = COALESCE(NULLIF($3, ''), label),
		    room_id = $4,
		    room_name = $5,
		    pos_x = $6,
		    pos_y = $7,
		    ip_address = NULLIF($8, '')::inet,
		    ssid_or_vlan = $9,
		    notes = $10,
		    updated_at = NOW()
		WHERE id = $1 AND map_id = $2
	`, deviceID, mapID, dev.Label, dev.RoomID, dev.RoomName, dev.PosX, dev.PosY, dev.IPAddress, dev.SSIDOrVLAN, dev.Notes)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memperbarui perangkat"})
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "perangkat tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Perangkat diperbarui"})
}

func (s *Server) deleteDevice(w http.ResponseWriter, r *http.Request) {
	mapID := chi.URLParam(r, "id")
	deviceID := chi.URLParam(r, "deviceId")
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	tag, err := s.db.Exec(ctx, `DELETE FROM network_devices WHERE id = $1 AND map_id = $2`, deviceID, mapID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghapus perangkat"})
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "perangkat tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Perangkat dihapus"})
}

func (s *Server) addLink(w http.ResponseWriter, r *http.Request) {
	mapID := chi.URLParam(r, "id")
	var link LinkInput
	if err := json.NewDecoder(r.Body).Decode(&link); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "payload koneksi tidak valid"})
		return
	}
	if link.LinkType == "" {
		link.LinkType = "lan"
	}
	if link.RoutingStyle == "" {
		link.RoutingStyle = "orthogonal"
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var id string
	err := s.db.QueryRow(ctx, `
		INSERT INTO network_links (map_id, source_node_id, target_node_id, link_type, routing_style, port_info)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id
	`, mapID, link.SourceNodeID, link.TargetNodeID, link.LinkType, link.RoutingStyle, link.PortInfo).Scan(&id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal membuat garis koneksi"})
		return
	}
	writeJSON(w, http.StatusCreated, map[string]string{"id": id})
}

func (s *Server) deleteLink(w http.ResponseWriter, r *http.Request) {
	mapID := chi.URLParam(r, "id")
	linkID := chi.URLParam(r, "linkId")
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	tag, err := s.db.Exec(ctx, `DELETE FROM network_links WHERE id = $1 AND map_id = $2`, linkID, mapID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghapus garis koneksi"})
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "garis koneksi tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Garis koneksi dihapus"})
}
